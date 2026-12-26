import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  EntityManager,
  EntityTarget,
  In,
  IsNull,
  Not,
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
import { EmailEntity } from '@/auth/emails/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { ActiveStatusEnum, ContactDocumentTypeEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

const CANDIDATE_HOME_ADDRESS_LABEL = 'Home';

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async findConflict(fields: ContactUniqueFields, ignoreId?: string) {
    const query = this.conflictQuery(fields, ignoreId);

    return query === null ? false : query.getExists();
  }

  // Same match as findConflict(), returning the contacts. Their mobiles are
  // loaded when mobiles are checked, so the caller can tell which field
  // conflicts. manager runs it inside the caller's transaction.
  async findConflictingContacts(
    fields: ContactUniqueFields,
    ignoreId?: string,
    manager?: EntityManager,
  ): Promise<ContactEntity[]> {
    const query = this.conflictQuery(fields, ignoreId, 'contact', manager);

    if (query === null) {
      return [];
    }

    // conflictQuery joins the mobiles as `contact_mobiles` when given.
    if ((fields.mobiles?.length ?? 0) > 0) {
      query.addSelect('contact_mobiles');
    }

    return query.getMany();
  }

  // Contacts other than ignoreId with one of the emails, mobiles or the
  // LinkedIn URL; null when none is given. alias names the contact table, so
  // the query can sit inside another one on contacts. manager runs it inside
  // the caller's transaction.
  private conflictQuery(
    fields: ContactUniqueFields,
    ignoreId?: string,
    alias = 'contact',
    manager?: EntityManager,
  ) {
    const hasEmails = (fields.emails?.length ?? 0) > 0;
    const hasMobiles = (fields.mobiles?.length ?? 0) > 0;
    const hasLinkedinUrl =
      fields.linkedinUrl != null && fields.linkedinUrl !== '';

    if (!hasEmails && !hasMobiles && !hasLinkedinUrl) {
      return null;
    }

    const queryBuilder = (manager ?? this.repository.manager)
      .getRepository(ContactEntity)
      .createQueryBuilder(alias);

    if (hasEmails) {
      queryBuilder.leftJoin(`${alias}.emails`, `${alias}_emails`);
    }

    if (hasMobiles) {
      queryBuilder.leftJoin(`${alias}.mobiles`, `${alias}_mobiles`);
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (hasEmails) {
          qb.orWhere(`${alias}_emails.email IN (:...conflictEmails)`, {
            conflictEmails: fields.emails,
          });
        }

        if (hasMobiles) {
          qb.orWhere(`${alias}_mobiles.mobile IN (:...conflictMobiles)`, {
            conflictMobiles: fields.mobiles,
          });
        }

        if (hasLinkedinUrl) {
          qb.orWhere(`${alias}.linkedinUrl = :conflictLinkedinUrl`, {
            conflictLinkedinUrl: fields.linkedinUrl,
          });
        }
      }),
    );

    if (ignoreId !== undefined && ignoreId !== '') {
      queryBuilder.andWhere(`${alias}.contactId != :conflictIgnoreId`, {
        conflictIgnoreId: ignoreId,
      });
    }

    return queryBuilder;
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
  // what role it has, with whether another contact already has one of the
  // unique fields (see findConflict()). One query: role is a many-to-one
  // join and the conflict check a subquery. Null when the contact is missing.
  async findOneLean(id: string, uniqueFields: ContactUniqueFields = {}) {
    const query = this.repository
      .createQueryBuilder('contact')
      .leftJoin('contact.role', 'role')
      .select(['contact.contactId', 'role.roleId', 'role.name'])
      .where('contact.contactId = :id', { id });
    const conflict = this.conflictQuery(uniqueFields, id, 'other');

    if (conflict !== null) {
      query
        .addSelect(`EXISTS (${conflict.select('1').getQuery()})`, 'conflict')
        .setParameters({ ...conflict.getParameters(), id });
    }

    const { entities, raw } = await query.getRawAndEntities<{
      conflict?: boolean;
    }>();
    const contact = entities.at(0);

    return contact === undefined
      ? null
      : { contact, hasConflict: raw[0].conflict === true };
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

  // The contact's role as it is now, kept from being renamed or deleted (see
  // findRoleForUpdate()). The caller holds the contact's lock.
  async findContactRoleForUpdate(contactId: string, manager: EntityManager) {
    const contact = await manager.findOne(ContactEntity, {
      select: { contactId: true, roleId: true },
      where: { contactId },
    });

    return contact === null
      ? null
      : this.findRoleForUpdate(contact.roleId, manager);
  }

  // Any casing: older rows weren't always saved in lowercase.
  hasEmail(contactId: string, email: string, manager: EntityManager) {
    return manager
      .getRepository(EmailEntity)
      .createQueryBuilder('emails')
      .where('emails.contactId = :contactId', { contactId })
      .andWhere('LOWER(emails.email) = LOWER(:email)', { email })
      .getExists();
  }

  findVerifiedEmails(contactId: string, manager: EntityManager) {
    return manager.find(EmailEntity, {
      select: { emailId: true, email: true },
      where: { contactId, verifiedAt: Not(IsNull()) },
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

  // Only the columns the employer profile shows. Not findOne(): its LIMIT makes
  // TypeORM build invalid SQL when relations are ordered and each one loads in
  // its own query. contactId is unique, so there is at most one row.
  async findEmployerProfile(contactId: string) {
    const contacts = await this.repository.find({
      where: { contactId },
      relations: {
        emails: true,
        mobiles: true,
        school: true,
        employmentHistories: true,
      },
      select: {
        contactId: true,
        firstName: true,
        lastName: true,
        bio: true,
        profileUrl: true,
        linkedinUrl: true,
        unverifiedSchoolName: true,
        emails: { emailId: true, email: true, isPrimary: true },
        mobiles: { mobileId: true, mobile: true, isPrimary: true },
        school: {
          schoolId: true,
          name: true,
          slug: true,
          logoUrl: true,
          website: true,
          sector: true,
          type: true,
          studentCount: true,
        },
        employmentHistories: {
          contactEmploymentHistoryId: true,
          title: true,
          schoolName: true,
          employerName: true,
          fromDate: true,
          toDate: true,
          currentlyWorking: true,
        },
      },
      order: {
        emails: { isPrimary: 'DESC' },
        mobiles: { isPrimary: 'DESC' },
        employmentHistories: { fromDate: 'DESC' },
      },
      relationLoadStrategy: 'query',
    });

    return contacts.at(0) ?? null;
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

  // Only the columns the job application form takes: the primary email and
  // mobile, the "Home" address, the primary resume and the latest cover
  findApplicationAutofill(contactId: string) {
    return this.repository.manager.transaction('REPEATABLE READ', (manager) =>
      this.readApplicationAutofill(contactId, manager),
    );
  }

  // The contact comes in one find, its short lists (emails, mobiles,
  // addresses) loaded by their own queries, not joins. The ordered lists each
  // get their own query below, as in readCandidateProfile: ordering a
  // relation in the root find makes TypeORM join it even with the 'query'
  // strategy, and those joins multiply each other's rows. A relation's rows
  // can't be filtered in the find, so the primary email and mobile, the
  // "Home" address, the primary resume and the latest cover letter are picked
  // from them. Each relation's id is selected: TypeORM matches the rows to
  // the contact by it.
  private async readApplicationAutofill(
    contactId: string,
    manager: EntityManager,
  ) {
    const contact = await manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .setFindOptions({
        select: {
          contactId: true,
          firstName: true,
          lastName: true,
          linkedinUrl: true,
          gender: true,
          preferredContactMethod: true,
          role: { roleId: true, name: true },
          emails: { emailId: true, email: true, isPrimary: true },
          mobiles: { mobileId: true, mobile: true, isPrimary: true },
          addresses: {
            contactAddressId: true,
            label: true,
            addressLine1: true,
            addressLine2: true,
            country: true,
            countryCode: true,
            state: true,
            stateCode: true,
            city: true,
            zipCode: true,
            location: true,
          },
        },
        relations: {
          role: true,
          emails: true,
          mobiles: true,
          addresses: true,
        },
        relationLoadStrategy: 'query',
        where: { contactId },
      })
      .getOne();

    if (contact === null) {
      return null;
    }

    // One after another: a transaction has one connection, which runs one
    // query at a time anyway.
    const educations = await manager.find(ContactEducationEntity, {
      select: {
        contactEducationId: true,
        nameOfSchool: true,
        educationLevel: true,
        address: true,
        degree: true,
        gpa: true,
        graduationDate: true,
        isCurrentlyPersuing: true,
      },
      where: { contactId },
      order: { graduationDate: { direction: 'DESC', nulls: 'FIRST' } },
    });
    const employmentHistories = await manager.find(
      ContactEmploymentHistoryEntity,
      {
        select: {
          contactEmploymentHistoryId: true,
          schoolName: true,
          title: true,
          description: true,
          fromDate: true,
          toDate: true,
          currentlyWorking: true,
        },
        where: { contactId },
        order: { fromDate: 'DESC' },
      },
    );
    const certifications = await manager.find(ContactCertificationEntity, {
      select: {
        contactCertificationId: true,
        certificationAreaId: true,
        certificationArea: true,
        certificateId: true,
        issueDate: true,
        expirationDate: true,
        doesNotExpire: true,
        address: true,
      },
      where: { contactId },
      order: { createdAt: 'DESC' },
    });
    const documents = await manager.find(ContactDocumentEntity, {
      select: {
        contactDocumentId: true,
        type: true,
        isPrimary: true,
        fileUrl: true,
      },
      where: { contactId },
      order: { createdAt: 'DESC' },
    });

    return {
      contact,
      primaryEmail: contact.emails?.find(({ isPrimary }) => isPrimary) ?? null,
      primaryMobile:
        contact.mobiles?.find(({ isPrimary }) => isPrimary) ?? null,
      homeAddress:
        contact.addresses?.find(
          ({ label }) => label === CANDIDATE_HOME_ADDRESS_LABEL,
        ) ?? null,
      educations,
      employmentHistories,
      certifications,
      // Newest first, so the first cover letter is the latest.
      resume:
        documents.find(
          ({ type, isPrimary }) =>
            type === ContactDocumentTypeEnum.RESUME && isPrimary,
        ) ?? null,
      coverLetter:
        documents.find(
          ({ type }) => type === ContactDocumentTypeEnum.COVER_LETTER,
        ) ?? null,
    };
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
      ON CONFLICT ("contact_id", "label") WHERE "deleted_at" IS NULL DO UPDATE SET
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

  // Matches on a separate join, so the contact comes back with all of its
  // emails, not only the one searched for.
  findByEmail(email: string) {
    return this.repository
      .createQueryBuilder('contact')
      .innerJoin(
        'contact.emails',
        'matched_email',
        'matched_email.email = :email',
        {
          email,
        },
      )
      .leftJoinAndSelect('contact.emails', 'emails')
      .leftJoinAndSelect('contact.mobiles', 'mobiles')
      .leftJoinAndSelect('contact.role', 'role')
      .leftJoinAndSelect('contact.school', 'school')
      .getOne();
  }

  // A contact who has verified this email, whatever their role, i.e. one who
  // can log in with it. Used to stop guests applying under that email.
  async existsVerifiedAccountByEmail(email: string): Promise<boolean> {
    return this.repository
      .createQueryBuilder('contact')
      .innerJoin(
        'contact.emails',
        'email',
        'LOWER(email.email) = LOWER(:email) AND email.verifiedAt IS NOT NULL',
        { email },
      )
      .where('contact.deletedAt IS NULL')
      .getExists();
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
    const { onCreateEmailsAndMobiles, onBeforeCreate } = options;

    const contact = await this.repository.manager.transaction(
      async (manager) => {
        await onBeforeCreate?.(manager);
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
      const dynamicFields =
        (await options.getFieldsDynamically?.(current, manager)) ?? {};

      // Only the changed fields are written, so values loaded earlier can't
      // overwrite a concurrent change (and a loaded role relation can't win
      // over a changed roleId). update() writes them without save()'s
      // re-read of the row.
      const fields = Object.fromEntries(
        Object.entries({ ...dto, ...dynamicFields }).filter(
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

  // Locks the contact's row, then reads the active emails and mobiles about
  // to be replaced in a second statement. Not joined into the locking one:
  // under READ COMMITTED a statement that waited for the lock still reads
  // joined rows from the snapshot it started with, so a change committed by
  // the transaction it waited for would be missed. The new statement sees
  // it. Every write to a contact's emails and mobiles takes this lock first.
  private async lockWithEmailsAndMobiles(
    manager: EntityManager,
    contactId: string,
    { emails, mobiles }: ContactEmailsAndMobiles,
  ) {
    const contact = await manager.findOne(ContactEntity, {
      where: { contactId },
      lock: { mode: 'pessimistic_write' },
    });
    const withEmails = (emails?.length ?? 0) > 0;
    const withMobiles = (mobiles?.length ?? 0) > 0;

    if (contact === null || (!withEmails && !withMobiles)) {
      return contact;
    }

    const query = manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .select('contact.contactId')
      .where('contact.contactId = :contactId', { contactId });
    if (withEmails) {
      query.leftJoinAndSelect('contact.emails', 'email');
    }
    if (withMobiles) {
      query.leftJoinAndSelect('contact.mobiles', 'mobile');
    }
    const current = await query.getOne();

    return Object.assign(contact, {
      emails: current?.emails ?? [],
      mobiles: current?.mobiles ?? [],
    });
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
