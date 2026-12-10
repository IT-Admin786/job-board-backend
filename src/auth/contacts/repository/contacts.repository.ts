import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  EntityManager,
  EntityTarget,
  ObjectLiteral,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { FindContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import {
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
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ContactRepository {
  constructor(
    @InjectRepository(ContactEntity, 'postgres')
    private readonly repository: Repository<ContactEntity>,
  ) {}

  async findConflict(fields: ContactUniqueFields, ignoreId?: string) {
    const emailCount = fields.emails?.length ?? 0;
    const mobileCount = fields.mobiles?.length ?? 0;

    if (
      emailCount === 0 &&
      mobileCount === 0 &&
      (fields.linkedinUrl ?? '') === ''
    ) {
    const hasEmails = (fields.emails?.length ?? 0) > 0;
    const hasMobiles = (fields.mobiles?.length ?? 0) > 0;
    const hasLinkedinUrl =
      fields.linkedinUrl != null && fields.linkedinUrl !== '';

    if (!hasEmails && !hasMobiles && !hasLinkedinUrl) {
      return false;
    }

    const queryBuilder = this.repository.createQueryBuilder('contact');

    if (emailCount > 0) {
      queryBuilder.leftJoin('contact.emails', 'emails');
    }

    if (mobileCount > 0) {
    if (hasEmails) {
      queryBuilder.leftJoin('contact.emails', 'emails');
    }

    if (hasMobiles) {
      queryBuilder.leftJoin('contact.mobiles', 'mobiles');
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (emailCount > 0) {
          qb.orWhere('emails.email IN (:...emails)', { emails: fields.emails });
        }

        if (mobileCount > 0) {
        if (hasEmails) {
          qb.orWhere('emails.email IN (:...emails)', { emails: fields.emails });
        }

        if (hasMobiles) {
          qb.orWhere('mobiles.mobile IN (:...mobiles)', {
            mobiles: fields.mobiles,
          });
        }

        if ((fields.linkedinUrl ?? '') !== '') {
        if (hasLinkedinUrl) {
          qb.orWhere('contact.linkedinUrl = :linkedinUrl', {
            linkedinUrl: fields.linkedinUrl,
          });
        }
      }),
    );

    if ((ignoreId ?? '') !== '') {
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
    if ((dto.search ?? '') !== '') {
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

    if ((dto.roleId ?? '') !== '') {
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

  // The contact with only its role: one query, for checks that need no other
  // relation.
  findOneWithRoleById(id: string) {
    return this.repository
      .createQueryBuilder('contact')
      .leftJoinAndSelect('contact.role', 'role')
      .where('contact.contactId = :id', { id })
      .getOne();
  }

  // The contact with everything the candidate profile page shows, with the
  // created_at and updated_at that BaseEntity leaves unselected. Soft-deleted
  // rows of the relations are left out. Each collection is loaded in its own
  // query: joining them all in one would return their cross product.
  async findProfileById(id: string): Promise<ContactEntity | null> {
    const contact = await this.repository
      .createQueryBuilder('contact')
      .addSelect(['contact.createdAt', 'contact.updatedAt'])
      .leftJoinAndSelect('contact.role', 'role')
      .addSelect(['role.createdAt', 'role.updatedAt'])
      .leftJoinAndSelect('contact.school', 'school')
      .addSelect(['school.createdAt', 'school.updatedAt'])
      .where('contact.contactId = :id', { id })
      .getOne();

    if (contact == null) {
      return null;
    }

    const [
      emails,
      mobiles,
      addresses,
      certifications,
      languages,
      educations,
      employmentHistories,
      documents,
    ] = await Promise.all([
      this.findProfileRows(EmailEntity, id),
      this.findProfileRows(MobileNumberEntity, id),
      this.findProfileRows(ContactAddressEntity, id),
      this.findProfileRows(ContactCertificationEntity, id),
      this.findProfileRows(ContactLanguageEntity, id),
      this.findProfileRows(ContactEducationEntity, id, 'graduationDate'),
      this.findProfileRows(ContactEmploymentHistoryEntity, id, 'fromDate'),
      this.findProfileRows(ContactDocumentEntity, id, 'createdAt'),
    ]);

    return Object.assign(contact, {
      emails,
      mobiles,
      addresses,
      certifications,
      languages,
      educations,
      employmentHistories,
      documents,
    });
  }

  // A contact's rows of one profile collection, with their timestamps, newest
  // first by orderBy when given.
  private findProfileRows<T extends ObjectLiteral & { contactId: string }>(
    entity: EntityTarget<T>,
    contactId: string,
    orderBy?: keyof T & string,
  ): Promise<T[]> {
    const queryBuilder = this.repository.manager
      .createQueryBuilder(entity, 'row')
      .addSelect(['row.createdAt', 'row.updatedAt'])
      .where('row.contactId = :contactId', { contactId });

    if (orderBy != null) {
      queryBuilder.orderBy(`row.${orderBy}`, 'DESC');
    }

    return queryBuilder.getMany();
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

        if (onCreateEmailsAndMobiles != null) {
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
    const { onReplaceEmailsAndMobiles } = options;

    await this.repository.manager.transaction(async (manager) => {
      // Only the fields in dto are written: saving the whole loaded contact
      // would overwrite columns changed since it was read. The loaded role
      // relation would also win over a changed roleId.
      const changes = Object.fromEntries(
        Object.entries(dto).filter(([, value]) => value !== undefined),
      ) as ContactUpdate;
      if (Object.keys(changes).length > 0) {
        await manager.update(ContactEntity, contact.contactId, changes);
      }

      const emails = emailsAndMobiles.emails ?? [];
      const mobiles = emailsAndMobiles.mobiles ?? [];

      // Which rows to add or remove is worked out from the contact's current
      // emails and mobiles, read under a lock on the contact: the ones loaded
      // before the transaction may be stale, and two replacements running at
      // once would otherwise both keep or both add rows. Only the kind being
      // replaced is read.
      let contactEmails: EmailEntity[] = [];
      let contactMobiles: MobileNumberEntity[] = [];
      if (emails.length > 0 || mobiles.length > 0) {
        await manager.findOne(ContactEntity, {
          where: { contactId: contact.contactId },
          lock: { mode: 'pessimistic_write' },
        });
        [contactEmails, contactMobiles] = await Promise.all([
          emails.length > 0
            ? manager.find(EmailEntity, {
                where: { contactId: contact.contactId },
              })
            : [],
          mobiles.length > 0
            ? manager.find(MobileNumberEntity, {
                where: { contactId: contact.contactId },
              })
            : [],
        ]);
      }
      const newEmails: string[] = [];
      const newMobiles: string[] = [];
      const removingEmailsId: string[] = [];
      const removingMobilesId: string[] = [];

      if (emails.length > 0) {
        const currentEmails = contactEmails;

        const existingEmails: Set<string> = new Set();

        for (const email of currentEmails) {
          existingEmails.add(email.email);

          const present = emails.includes(email.email);
          if (!present) {
            removingEmailsId.push(email.emailId);
          }
        }

        for (const email of emails) {
          const alreadyPresent = existingEmails.has(email);
          if (!alreadyPresent) {
            newEmails.push(email);
          }
        }
      }

      if (mobiles.length > 0) {
        const currentMobiles = contactMobiles;

        const existingMobiles: Set<string> = new Set();

        for (const mobile of currentMobiles) {
          existingMobiles.add(mobile.mobile);

          const present = mobiles.includes(mobile.mobile);
          if (!present) {
            removingMobilesId.push(mobile.mobileId);
          }
        }

        for (const mobile of mobiles) {
          const alreadyPresent = existingMobiles.has(mobile);
          if (!alreadyPresent) {
            newMobiles.push(mobile);
          }
        }
      }

      if (
        (removingEmailsId.length > 0 ||
          removingMobilesId.length > 0 ||
          newEmails.length > 0 ||
          newMobiles.length > 0) &&
        onReplaceEmailsAndMobiles != null
      ) {
        await onReplaceEmailsAndMobiles(manager, contact, {
          added: { emails: newEmails, mobiles: newMobiles },
          removedIds: {
            emailIds: removingEmailsId,
            mobileIds: removingMobilesId,
          },
        });
      }
    });
      const {
        emails: contactEmails,
        mobiles: contactMobiles,
        school: _,
        role: __,
        ...rest
      } = contact;

      // The loaded role relation would win over a changed roleId on save.
      await manager.save(ContactEntity, { ...rest, ...dto });

      const emailChanges = this.diffValues(
        (contactEmails ?? []).map(({ emailId, email }) => ({
          id: emailId,
          value: email,
        })),
        emailsAndMobiles.emails ?? [],
      );
      const mobileChanges = this.diffValues(
        (contactMobiles ?? []).map(({ mobileId, mobile }) => ({
          id: mobileId,
          value: mobile,
        })),
        emailsAndMobiles.mobiles ?? [],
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
    });

    return this.findSavedContact(contact.contactId);
  }

  async deactivate(contact: ContactEntity) {
    contact.deactivatedAt = new Date();
    return this.repository.save(contact);
  }

  async activate(contact: ContactEntity) {
    contact.deactivatedAt = null;
    return this.repository.save(contact);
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
