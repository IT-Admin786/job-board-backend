import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindEmailDto } from '@/auth/emails/dto';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailCreate, EmailImportRow, EmailUpdate } from '@/auth/emails/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import {
  applyBooleanQueryFilter,
  chunk,
  paginate,
  pickPrimaries,
} from '@/shared/utils';

@Injectable()
export class EmailRepository {
  constructor(
    @InjectRepository(EmailEntity, 'postgres')
    private readonly repository: Repository<EmailEntity>,
  ) {}

  async findAll(dto: FindEmailDto) {
    const queryBuilder = this.repository.createQueryBuilder('emails');

    if (dto.contactId !== undefined) {
      queryBuilder.andWhere('emails.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.emailType != null) {
      queryBuilder.andWhere('emails.emailType = :emailType', {
        emailType: dto.emailType,
      });
    }

    applyBooleanQueryFilter(
      queryBuilder,
      'emails.verifiedAt IS NOT NULL',
      'emails.verifiedAt IS NULL',
      dto.verified,
    );

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findById(emailId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { emailId },
      withDeleted,
    });
  }

  async exists(email: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        email,
        ...(ignoreId !== undefined && {
          emailId: Not(ignoreId),
        }),
      },
    });
  }

  async existsMany(emails: string[], ignoreId?: string) {
    return this.repository.find({
      where: {
        email: In(emails),
        ...(ignoreId !== undefined && {
          emailId: Not(ignoreId),
        }),
      },
    });
  }

  async findOneByEmail(email: string, ignoreId?: string) {
    return this.repository.findOne({
      where: {
        email,
        ...(ignoreId !== undefined && {
          emailId: Not(ignoreId),
        }),
      },
    });
  }

  // Runs the work in one transaction.
  transaction<T>(work: (manager: EntityManager) => Promise<T>) {
    return this.repository.manager.transaction(work);
  }

  // Any casing: older rows weren't always saved in lowercase, so the same
  // address can have several rows.
  findAllByAddress(email: string, manager?: EntityManager) {
    return (manager?.getRepository(EmailEntity) ?? this.repository)
      .createQueryBuilder('emails')
      .where('LOWER(emails.email) = LOWER(:email)', { email })
      .getMany();
  }

  findPrimary(contactId: string, manager: EntityManager) {
    return manager.findOne(EmailEntity, {
      where: { contactId, isPrimary: true },
    });
  }

  // Saves the email, new or existing, as its contact's primary in place of
  // the current one. The caller holds the contact's lock (lockContacts()).
  async saveAsPrimary(email: EmailEntity, manager: EntityManager) {
    await manager.update(
      EmailEntity,
      { contactId: email.contactId, isPrimary: true },
      { isPrimary: false },
    );
    email.isPrimary = true;
    await manager.save(email);
  }

  contactExists(contactId: string) {
    return this.repository.manager.exists(ContactEntity, {
      where: { contactId },
    });
  }

  findAllForContact(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, emailIds: string[]) {
    return this.repository.find({
      where: { contactId, emailId: In(emailIds) },
    });
  }

  findActiveByEmails(emails: string[], ignoreIds: string[] = []) {
    return this.repository.find({
      where: {
        email: In(emails),
        ...(ignoreIds.length > 0 && { emailId: Not(In(ignoreIds)) }),
      },
    });
  }

  // A single save() of the whole array runs in one transaction, so either
  // every row is written or none are.
  saveMany(emails: EmailEntity[]) {
    return this.repository.save(emails);
  }

  build(dto: EmailCreate) {
    return this.repository.create(dto);
  }

  async create(dto: EmailCreate) {
    const newEmail = this.repository.create(dto);
    return await this.repository.save(newEmail);
  }

  async createMany(emailsDto: EmailCreate[], manager?: EntityManager) {
    const repository =
      manager !== undefined
        ? manager.getRepository(EmailEntity)
        : this.repository;

    const newEmails: EmailEntity[] = [];
    for (const email of emailsDto) {
      newEmails.push(repository.create(email));
    }
    return await repository.save(newEmails);
  }

  async update(email: EmailEntity, dto: EmailUpdate) {
    this.repository.merge(email, dto);
    return this.repository.save(email);
  }

  async delete(email: EmailEntity) {
    email.deletedAt = new Date();
    return this.repository.save(email);
  }

  async deleteMany(emailIds: string[], manager?: EntityManager) {
    const repository =
      manager !== undefined
        ? manager.getRepository(EmailEntity)
        : this.repository;

    await repository.softDelete({ emailId: In(emailIds) });
  }

  async restore(email: EmailEntity) {
    email.deletedAt = null;
    return this.repository.save(email);
  }

  // ====== Primary email ======

  // The contacts of the given emails, soft-deleted emails included.
  async findContactIds(emailIds: string[], manager?: EntityManager) {
    if (emailIds.length === 0) {
      return [];
    }

    const repository =
      manager !== undefined
        ? manager.getRepository(EmailEntity)
        : this.repository;

    const emails = await repository.find({
      select: { emailId: true, contactId: true },
      where: { emailId: In(emailIds) },
      withDeleted: true,
    });

    return emails.map(({ contactId }) => contactId);
  }

  // Which of the given contacts have an active email.
  async findContactIdsWithEmails(
    contactIds: string[],
    manager?: EntityManager,
  ) {
    const withEmails = new Set<string>();
    if (contactIds.length === 0) {
      return withEmails;
    }

    const repository =
      manager !== undefined
        ? manager.getRepository(EmailEntity)
        : this.repository;

    for (const ids of chunk(contactIds, BULK_INSERT_CHUNK_SIZE)) {
      const rows = await repository.find({
        select: { email: true, contactId: true },
        where: { contactId: In(ids) },
        withDeleted: true,
      });

      for (const { contactId } of rows) {
        withEmails.add(contactId);
      }
    }

    return withEmails;
  }

  // Re-picks each contact's primary email from its active emails (see
  // pickPrimaries()). Runs in the given transaction, or its own.
  async syncPrimary(contactIds: string[], manager?: EntityManager) {
    const uniqueIds = [...new Set(contactIds)];
    if (uniqueIds.length === 0) {
      return;
    }

    if (manager !== undefined) {
      return this.syncPrimaryInTransaction(uniqueIds, manager);
    }

    return this.repository.manager.transaction((transactionManager) =>
      this.syncPrimaryInTransaction(uniqueIds, transactionManager),
    );
  }

  // Makes the email its contact's primary in place of the current one.
  async makePrimary(email: EmailEntity) {
    await this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(EmailEntity);

      await this.lockContacts([email.contactId], manager);
      await repository.update(
        { contactId: email.contactId, isPrimary: true },
        { isPrimary: false },
      );
      await repository.update({ emailId: email.emailId }, { isPrimary: true });
    });
  }

  // ====== Do Not Disturb ======

  // The given addresses whose contact has Do Not Disturb on, lowercased.
  async findDndEmails(emails: string[]) {
    if (emails.length === 0) {
      return [];
    }

    const rows = await this.repository
      .createQueryBuilder('emails')
      .setFindOptions({
        select: { email: true },
      })
      .innerJoin('emails.contact', 'contact')
      .where('LOWER(emails.email) IN (:...emails)', { emails: emails })
      .andWhere('contact.dndAt IS NOT NULL')
      .getMany();

    return rows.map(({ email }) => email);
  }

  // Bulk contact import: one INSERT per chunk. Rows whose email is already
  // active on any contact are left out (see UQ_ACTIVE_EMAILS_EMAIL).
  // Returns the emails that were inserted, lowercased.
  async insertManyIgnoringDuplicates(
    emails: EmailImportRow[],
    manager: EntityManager,
  ) {
    const inserted = new Set<string>();

    for (const rows of chunk(emails, BULK_INSERT_CHUNK_SIZE)) {
      const result = await manager
        .createQueryBuilder()
        .insert()
        .into(EmailEntity)
        .values(rows)
        .orIgnore()
        .returning(['email'])
        .execute();

      for (const row of result.raw as Pick<EmailEntity, 'email'>[]) {
        inserted.add(row.email.toLowerCase());
      }
    }

    return inserted;
  }

  // ====== Helper functions ======

  // Locks the contacts' rows, in a fixed order, so two writes to the same
  // contact's emails can't pick different primaries at once. Returns the
  // contacts found, soft-deleted and deactivated ones included.
  lockContacts(contactIds: string[], manager: EntityManager) {
    return manager.find(ContactEntity, {
      select: { contactId: true, deletedAt: true, deactivatedAt: true },
      where: { contactId: In(contactIds) },
      order: { contactId: 'ASC' },
      lock: { mode: 'pessimistic_write' },
      withDeleted: true,
    });
  }

  private async syncPrimaryInTransaction(
    contactIds: string[],
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(EmailEntity);

    for (const ids of chunk(contactIds, BULK_INSERT_CHUNK_SIZE)) {
      await this.lockContacts(ids, manager);

      const emails = await repository.find({
        where: { contactId: In(ids) },
      });

      const contactPrimaryEmails = pickPrimaries(emails);
      const primaryEmails = [...contactPrimaryEmails.values()];
      const primaryIds = primaryEmails.map(({ emailId }) => emailId);

      // Cleared first, since the unique index allows one primary per contact
      // at any moment. update() doesn't skip soft-deleted rows, so a deleted
      // primary is cleared too and can't clash when it's restored.
      await repository.update(
        {
          contactId: In(ids),
          isPrimary: true,
          ...(primaryIds.length > 0 && { emailId: Not(In(primaryIds)) }),
        },
        { isPrimary: false },
      );

      if (primaryIds.length > 0) {
        await repository.update(
          { emailId: In(primaryIds), isPrimary: false },
          { isPrimary: true },
        );
      }
    }
  }
}
