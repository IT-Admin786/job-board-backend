import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  EntityManager,
  EntityTarget,
  In,
  ObjectLiteral,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { FindContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  CandidateLocation,
  ContactCreate,
  ContactCreateOptions,
  ContactEmailsAndMobiles,
  ContactImportCreate,
  ContactImportFields,
  ContactImportIdentifiers,
  ContactUniqueFields,
  ContactUpdate,
  ContactUpdateOptions,
} from '@/auth/contacts/type';
import { RoleEntity } from '@/auth/roles/entity';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

const CANDIDATE_HOME_ADDRESS_LABEL = 'Home';

type LockedProfileImage = Pick<ContactEntity, 'profileUrl'> & {
  usedElsewhere: boolean;
};

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async findConflict(fields: ContactUniqueFields, ignoreId?: string) {
    const hasEmails = (fields.emails?.length ?? 0) > 0;
    const hasMobiles = (fields.mobiles?.length ?? 0) > 0;
    const hasLinkedinUrl =
      fields.linkedinUrl != null && fields.linkedinUrl !== '';

    if (!hasEmails && !hasMobiles && !hasLinkedinUrl) {
      return false;
    }

    const queryBuilder = this.repository.createQueryBuilder('contact');

    if (hasEmails) {
      queryBuilder.leftJoin('contact.emails', 'emails');
    }

    if (hasMobiles) {
      queryBuilder.leftJoin('contact.mobiles', 'mobiles');
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (hasEmails) {
          qb.orWhere('emails.email IN (:...emails)', { emails: fields.emails });
        }

        if (hasMobiles) {
          qb.orWhere('mobiles.mobile IN (:...mobiles)', {
            mobiles: fields.mobiles,
          });
        }

        if (hasLinkedinUrl) {
          qb.orWhere('contact.linkedinUrl = :linkedinUrl', {
            linkedinUrl: fields.linkedinUrl,
          });
        }
      }),
    );

    if (ignoreId !== undefined && ignoreId !== '') {
      queryBuilder.andWhere('contact.contactId != :ignoreId', { ignoreId });
    }

    return queryBuilder.getExists();
  }

  findAll(dto: FindContactDto) {
    const queryBuilder = this.repository.createQueryBuilder('contact');

    queryBuilder
      .leftJoinAndSelect('contact.role', 'role')
      .leftJoinAndSelect('contact.emails', 'emails')
      .leftJoinAndSelect('contact.mobiles', 'mobiles');

    this.applyFilters(queryBuilder, dto);
    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // The ids of the contacts findAll() would return, without paging, as a
  // query to use in another query: `contactId IN (${query.getQuery()})`
  // with its parameters.
  filteredIdsQuery(dto: Omit<FindContactDto, 'page' | 'limit'>) {
    const queryBuilder = this.repository
      .createQueryBuilder('contact')
      .select('DISTINCT contact.contactId')
      .leftJoin('contact.emails', 'emails')
      .leftJoin('contact.mobiles', 'mobiles');

    return this.applyFilters(queryBuilder, dto);
  }

  // Needs the emails and mobiles relations joined as `emails` and `mobiles`.
  private applyFilters(
    queryBuilder: SelectQueryBuilder<ContactEntity>,
    dto: Omit<FindContactDto, 'page' | 'limit'>,
  ) {
    if (dto.search != null && dto.search !== '') {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where(
            "CONCAT_WS(' ', contact.firstName, contact.lastName) ILIKE :search",
            { search },
          )
            .orWhere('emails.email ILIKE :search', { search })
            .orWhere('mobiles.mobile ILIKE :search', { search });
        }),
      );
    }

    if (dto.roleId != null && dto.roleId !== '') {
      queryBuilder.andWhere('contact.roleId = :roleId', {
        roleId: dto.roleId,
      });
    }

    if (dto.gender != null) {
      queryBuilder.andWhere('contact.gender = :gender', {
        gender: dto.gender,
      });
    }

    switch (dto.status) {
      case ActiveStatusEnum.ALL:
        break;
      case ActiveStatusEnum.INACTIVE:
        queryBuilder.andWhere('contact.deactivatedAt IS NOT NULL');
        break;
      case ActiveStatusEnum.ACTIVE:
      case undefined:
        queryBuilder.andWhere('contact.deactivatedAt IS NULL');
    }

    return queryBuilder;
  }

  // An active contact with only their primary email (if any) loaded into
  // emails. Null when the contact is missing, deleted or deactivated.
  findActiveWithPrimaryEmail(contactId: string) {
    return this.repository
      .createQueryBuilder('contact')
      .leftJoinAndSelect(
        'contact.emails',
        'email',
        'email.isPrimary = TRUE AND email.deletedAt IS NULL',
      )
      .where('contact.contactId = :contactId', { contactId })
      .andWhere('contact.deactivatedAt IS NULL')
      .getOne();
  }

  // Only the id and role name, to check that an active contact exists and
  // what role it has. One query: role is a many-to-one join.
  findOneLean(id: string) {
    return this.repository
      .createQueryBuilder('contact')
      .leftJoin('contact.role', 'role')
      .select(['contact.contactId', 'role.roleId', 'role.name'])
      .where('contact.contactId = :id', { id })
      .getOne();
  }

  // Runs the work in a transaction holding the contact's row lock, given its
  // profile url (soft-deleted contacts included; null when it doesn't
  // exist). Every profileUrl write (updateWithoutRefresh()) takes the same
  // lock, so the url can't be set meanwhile.
  // usedElsewhere: whether another contact - soft-deleted ones included,
  // since a restore brings their image back - has imageUrl as its profile
  // image, read in the same query. Exact match: another spelling of the same
  // file isn't found.
  withLockedProfileUrl<T>(
    id: string,
    imageUrl: string,
    work: (contact: LockedProfileImage | null) => Promise<T>,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      const { entities, raw } = await manager
        .getRepository(ContactEntity)
        .createQueryBuilder('contact')
        .withDeleted()
        .select(['contact.contactId', 'contact.profileUrl'])
        .addSelect(
          `EXISTS (SELECT 1 FROM "auth"."contacts" other
            WHERE other.profile_url = :imageUrl
            AND other.contact_id <> contact.contact_id)`,
          'used_elsewhere',
        )
        .where('contact.contactId = :id', { id, imageUrl })
        .setLock('pessimistic_write')
        .getRawAndEntities<{ used_elsewhere: boolean }>();

      const contact = entities.at(0);

      return work(
        contact === undefined
          ? null
          : {
              profileUrl: contact.profileUrl,
              usedElsewhere: raw[0].used_elsewhere,
            },
      );
    });
  }

  // The contact's role, share-locked until the transaction ends, so it can't
  // be renamed or deleted meanwhile; null when it is soft-deleted. A share
  // lock doesn't block other updates holding it, so candidates' updates
  // don't wait for each other. Taken after the contact's lock; renaming or
  // deleting a role locks no contact, so the two can't deadlock.
  findRoleForUpdate(roleId: string, manager: EntityManager) {
    return manager.findOne(RoleEntity, {
      select: { roleId: true, name: true },
      where: { roleId },
      lock: { mode: 'pessimistic_read' },
    });
  }

  // Locks the contacts' rows in id order, the order every other contact
  // lock follows (see MobileNumberRepository.lockContacts()), so
  // transactions locking overlapping contacts can't deadlock.
  async lockContacts(contactIds: string[], manager: EntityManager) {
    if (contactIds.length === 0) {
      return;
    }

    await manager.find(ContactEntity, {
      select: { contactId: true },
      where: { contactId: In([...new Set(contactIds)]) },
      order: { contactId: 'ASC' },
      lock: { mode: 'pessimistic_write' },
      withDeleted: true,
    });
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        contactId: id,
      },
      relations: {
        emails: true,
        mobiles: true,
        role: true,
        school: true,
      },
      withDeleted,
    });
  }

  // Everything shown on the candidate profile, soft-deleted rows left out.
  // The contact comes in one query, then each collection in its own ordered
  // query: a fixed number of queries and no N+1. All of them read one
  // REPEATABLE READ snapshot, so an update committing meanwhile is seen in
  // all of them or none. They share the transaction's connection, which runs
  // them one after another.
  findCandidateProfile(contactId: string) {
    return this.repository.manager.transaction('REPEATABLE READ', (manager) =>
      this.readCandidateProfile(contactId, manager),
    );
  }

  private async readCandidateProfile(
    contactId: string,
    manager: EntityManager,
  ) {
    // createdAt/updatedAt are hidden by BaseEntity; the response shows them,
    // nested records' included. passwordHash and document fileUrl stay hidden.
    const contact = await manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .leftJoinAndSelect('contact.role', 'role')
      .leftJoinAndSelect('contact.emails', 'emails')
      .leftJoinAndSelect('contact.mobiles', 'mobiles')
      .addSelect(
        ['contact', 'role', 'emails', 'mobiles'].flatMap((alias) => [
          `${alias}.createdAt`,
          `${alias}.updatedAt`,
        ]),
      )
      .where('contact.contactId = :contactId', { contactId })
      .getOne();

    if (contact === null) {
      return null;
    }

    const collection = <T extends ObjectLiteral>(
      entity: EntityTarget<T>,
      alias: string,
    ) =>
      manager
        .createQueryBuilder(entity, alias)
        .addSelect([`${alias}.createdAt`, `${alias}.updatedAt`])
        .where(`${alias}.contactId = :contactId`, { contactId });

    // One after another: a transaction has one connection, which runs one
    // query at a time anyway (pg deprecates queueing them in parallel).
    const addresses = await collection(ContactAddressEntity, 'address')
      .orderBy('address.createdAt', 'DESC')
      .getMany();
    const employmentHistories = await collection(
      ContactEmploymentHistoryEntity,
      'employment',
    )
      .orderBy('employment.fromDate', 'DESC')
      .getMany();
    const educations = await collection(ContactEducationEntity, 'education')
      .orderBy('education.graduationDate', 'DESC', 'NULLS FIRST')
      .getMany();
    const documents = await collection(ContactDocumentEntity, 'document')
      .orderBy('document.type', 'ASC')
      .addOrderBy('document.createdAt', 'DESC')
      .getMany();
    const languages = await collection(ContactLanguageEntity, 'language')
      .orderBy('language.createdAt', 'DESC')
      .getMany();
    const references = await collection(ContactReferenceEntity, 'reference')
      .orderBy('reference.createdAt', 'DESC')
      .getMany();
    const certifications = await collection(
      ContactCertificationEntity,
      'certification',
    )
      .orderBy('certification.createdAt', 'DESC')
      .getMany();

    return Object.assign(contact, {
      addresses,
      employmentHistories,
      educations,
      documents,
      languages,
      references,
      certifications,
    });
  }

  // The candidate's location lives on their "Home" address; other addresses
  // are left alone. Without one, it is created in the United States; a
  // soft-deleted one is restored instead, since the (contact_id, label)
  // unique index still counts deleted rows. The location is always in the
  // United States. The street lines, state code and coordinates are kept when
  // the location is unchanged, and cleared when it changes, since they no
  // longer match it. City and state are compared ignoring case and
  // surrounding spaces, so a respelled location keeps them.
  // One statement; TypeORM's upsert() can't keep a column conditionally.
  async saveCandidateLocation(
    manager: EntityManager,
    contactId: string,
    { city, state, zipCode }: CandidateLocation,
  ) {
    const unchanged = `(lower(btrim(address.city)), lower(btrim(address.state)), address.zip_code, address.country_code)
      IS NOT DISTINCT FROM (lower(btrim(EXCLUDED.city)), lower(btrim(EXCLUDED.state)), EXCLUDED.zip_code, EXCLUDED.country_code)`;

    await manager.query(
      `INSERT INTO "auth"."contact_addresses" AS address
        ("contact_id", "label", "city", "state", "zip_code", "country", "country_code")
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT ("contact_id", "label") DO UPDATE SET
        "city" = EXCLUDED.city,
        "state" = EXCLUDED.state,
        "zip_code" = EXCLUDED.zip_code,
        "country" = EXCLUDED.country,
        "country_code" = EXCLUDED.country_code,
        "address_line_1" = CASE WHEN ${unchanged} THEN address.address_line_1 END,
        "address_line_2" = CASE WHEN ${unchanged} THEN address.address_line_2 END,
        "state_code" = CASE WHEN ${unchanged} THEN address.state_code END,
        "location" = CASE WHEN ${unchanged} THEN address.location END,
        "deleted_at" = NULL,
        "updated_at" = now()`,
      [
        contactId,
        CANDIDATE_HOME_ADDRESS_LABEL,
        city,
        state,
        zipCode,
        'United States',
        'US',
      ],
    );
  }

  findByEmail(email: string) {
    return this.repository.findOne({
      where: {
        emails: {
          email: email,
        },
      },
      relations: {
        emails: true,
        mobiles: true,
        role: true,
        school: true,
      },
    });
  }

  findByEmailWithPassword(email: string) {
    return this.repository
      .createQueryBuilder('contact')
      .addSelect('contact.passwordHash')
      .innerJoinAndSelect(
        'contact.emails',
        'email',
        'LOWER(email.email) = LOWER(:email)',
        { email },
      )
      .where('contact.deletedAt IS NULL')
      .getOne();
  }

  async create(
    dto: ContactCreate,
    emailsAndMobiles: ContactEmailsAndMobiles = {},
    options: ContactCreateOptions = {},
  ) {
    const { onCreateEmailsAndMobiles } = options;

    const contact = await this.repository.manager.transaction(
      async (manager) => {
        const newContact = manager.create(ContactEntity, dto);
        const savedContact = await manager.save(newContact);

        if (onCreateEmailsAndMobiles !== undefined) {
          await onCreateEmailsAndMobiles(
            manager,
            savedContact,
            emailsAndMobiles,
          );
        }

        return savedContact;
      },
    );

    return this.findSavedContact(contact.contactId);
  }

  async assignNewRole(contact: ContactEntity, role: RoleEntity) {
    return this.repository.update(
      { contactId: contact.contactId },
      { roleId: role.roleId },
    );
  }

  async update(
    contact: ContactEntity,
    dto: ContactUpdate,
    emailsAndMobiles: ContactEmailsAndMobiles = {},
    options: ContactUpdateOptions = {},
  ) {
    await this.updateWithoutRefresh(contact, dto, emailsAndMobiles, options);
    return this.findSavedContact(contact.contactId);
  }

  async updateWithoutRefresh(
    contact: ContactEntity,
    dto: ContactUpdate,
    emailsAndMobiles: ContactEmailsAndMobiles = {},
    options: ContactUpdateOptions = {},
  ) {
    const { onCreateEmailsAndMobiles, onRemoveEmailsAndMobiles } = options;
    const { contactId } = contact;

    await this.repository.manager.transaction(async (manager) => {
      // Concurrent updates of the same contact run one after another, and
      // see the contact as the previous one left it.
      const current = await this.lockWithEmailsAndMobiles(
        manager,
        contactId,
        emailsAndMobiles,
      );

      // Deleted since it was read.
      if (current === null) {
        throw new NotFoundException('Contact not found');
      }
      await options.onLocked?.(current, manager);

      // Only the changed fields are written, so values loaded earlier can't
      // overwrite a concurrent change (and a loaded role relation can't win
      // over a changed roleId). update() writes them without save()'s
      // re-read of the row.
      const fields = Object.fromEntries(
        Object.entries(dto).filter(
          ([, value]) => (value as unknown) !== undefined,
        ),
      ) as QueryDeepPartialEntity<ContactEntity>;
      if (Object.keys(fields).length > 0) {
        await manager.update(ContactEntity, { contactId }, fields);
      }

      const { emailChanges, mobileChanges } = this.diffEmailsAndMobiles(
        current,
        emailsAndMobiles,
      );

      const hasRemovals =
        emailChanges.removedIds.length > 0 ||
        mobileChanges.removedIds.length > 0;
      if (hasRemovals && onRemoveEmailsAndMobiles !== undefined) {
        await onRemoveEmailsAndMobiles(manager, {
          emailIds: emailChanges.removedIds,
          mobileIds: mobileChanges.removedIds,
        });
      }

      const hasAdditions =
        emailChanges.added.length > 0 || mobileChanges.added.length > 0;
      if (hasAdditions && onCreateEmailsAndMobiles !== undefined) {
        await onCreateEmailsAndMobiles(manager, contact, {
          emails: emailChanges.added,
          mobiles: mobileChanges.added,
        });
      }

      if (options.onUpdated !== undefined) {
        const mobilesChanged =
          mobileChanges.removedIds.length > 0 || mobileChanges.added.length > 0;
        await options.onUpdated(manager, mobilesChanged);
      }
    });
  }

  // Sets only deactivatedAt, under the contact's lock as every other contact
  // update takes it, so a concurrent update is neither overwritten nor
  // interleaved. False when the contact doesn't exist.
  setDeactivatedAt(contactId: string, deactivatedAt: Date | null) {
    return this.repository.manager.transaction(async (manager) => {
      const current = await manager.findOne(ContactEntity, {
        select: { contactId: true },
        where: { contactId },
        lock: { mode: 'pessimistic_write' },
      });

      if (current === null) {
        return false;
      }

      await manager.update(ContactEntity, { contactId }, { deactivatedAt });

      return true;
    });
  }

  async delete(id: string) {
    return this.repository.softDelete({ contactId: id });
  }

  async restore(id: string) {
    return this.repository.restore({ contactId: id });
  }

  // ====== Bulk contact import ======

  // Contacts - soft-deleted ones included - with one of the given active
  // emails or mobiles, or one of the LinkedIn URLs. Only the matching emails
  // and mobiles are loaded with them.
  findAllByImportIdentifiers(
    { emails, mobiles, linkedinUrls }: ContactImportIdentifiers,
    manager: EntityManager,
  ) {
    return manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .withDeleted()
      .addSelect('contact.deletedAt')
      .innerJoinAndSelect('contact.role', 'role')
      .leftJoinAndSelect(
        'contact.emails',
        'email',
        'email.deletedAt IS NULL AND LOWER(email.email) = ANY(:emails)',
        { emails },
      )
      .leftJoinAndSelect(
        'contact.mobiles',
        'mobile',
        'mobile.deletedAt IS NULL AND mobile.mobile = ANY(:mobiles)',
        { mobiles },
      )
      .where('email.emailId IS NOT NULL')
      .orWhere('mobile.mobileId IS NOT NULL')
      .orWhere('LOWER(contact.linkedinUrl) = ANY(:linkedinUrls)', {
        linkedinUrls,
      })
      .getMany();
  }

  // Contacts - soft-deleted ones included - with the given ids, used as
  // contact_key in a file.
  findAllByIdsForImport(contactIds: string[], manager: EntityManager) {
    if (contactIds.length === 0) {
      return Promise.resolve([]);
    }

    return manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .withDeleted()
      .addSelect('contact.deletedAt')
      .innerJoinAndSelect('contact.role', 'role')
      .where('contact.contactId IN (:...contactIds)', { contactIds })
      .getMany();
  }

  // One INSERT per chunk of contacts.
  async insertMany(contacts: ContactImportCreate[], manager: EntityManager) {
    const repository = manager.getRepository(ContactEntity);

    await repository.save(repository.create(contacts), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }

  async updateForImport(
    contactId: string,
    fields: ContactImportFields,
    manager: EntityManager,
  ) {
    await manager.getRepository(ContactEntity).update({ contactId }, fields);
  }

  // For re-reading a contact this repository has just saved, so it exists.
  private async findSavedContact(contactId: string) {
    const contact = await this.findOneById(contactId);

    if (contact === null) {
      throw new Error(`Contact ${contactId} not found after saving it`);
    }

    return contact;
  }

  // Read inside update()'s transaction, not taken from the contact passed in,
  // so the diff is made against the emails/mobiles saved now. Only the lists
  // being replaced are read.
  // Locks the contact's row and, in the same query, reads the active emails
  // and mobiles about to be replaced. Only the contact row is locked
  // (FOR UPDATE OF contact): every write to its emails and mobiles takes
  // this lock first.
  private lockWithEmailsAndMobiles(
    manager: EntityManager,
    contactId: string,
    { emails, mobiles }: ContactEmailsAndMobiles,
  ) {
    const query = manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .where('contact.contactId = :contactId', { contactId })
      .setLock('pessimistic_write', undefined, ['contact']);

    if ((emails?.length ?? 0) > 0) {
      query.leftJoinAndSelect('contact.emails', 'email');
    }
    if ((mobiles?.length ?? 0) > 0) {
      query.leftJoinAndSelect('contact.mobiles', 'mobile');
    }

    return query.getOne();
  }

  // What changes in the locked contact's emails and mobiles (see
  // diffValues()).
  private diffEmailsAndMobiles(
    { emails, mobiles }: ContactEntity,
    wanted: ContactEmailsAndMobiles,
  ) {
    return {
      emailChanges: this.diffValues(
        (emails ?? []).map(({ emailId, email }) => ({
          id: emailId,
          value: email,
        })),
        wanted.emails ?? [],
      ),
      mobileChanges: this.diffValues(
        (mobiles ?? []).map(({ mobileId, mobile }) => ({
          id: mobileId,
          value: mobile,
        })),
        wanted.mobiles ?? [],
      ),
    };
  }

  // Compares a contact's current emails/mobiles with the wanted list. An
  // empty wanted list means "leave them unchanged", not "remove them all".
  private diffValues(
    current: { id: string; value: string }[],
    wanted: string[],
  ) {
    if (wanted.length === 0) {
      return { added: [], removedIds: [] };
    }

    const currentValues = new Set(current.map(({ value }) => value));

    return {
      added: wanted.filter((value) => !currentValues.has(value)),
      removedIds: current
        .filter(({ value }) => !wanted.includes(value))
        .map(({ id }) => id),
    };
  }
}
