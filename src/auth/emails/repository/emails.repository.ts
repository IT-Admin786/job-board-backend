import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindEmailDto } from '@/auth/emails/dto';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailCreate, EmailImport, EmailUpdate } from '@/auth/emails/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { applyBooleanQueryFilter, chunk, paginate } from '@/shared/utils';

@Injectable()
export class EmailRepository {
  constructor(
    @InjectRepository(EmailEntity, 'postgres')
    private readonly repository: Repository<EmailEntity>,
  ) {}

  async findAll(dto: FindEmailDto) {
    const queryBuilder = this.repository.createQueryBuilder('emails');

    if (dto.contactId) {
      queryBuilder.andWhere('emails.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.emailType) {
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
        ...(ignoreId && {
          emailId: Not(ignoreId),
        }),
      },
    });
  }

  async existsMany(emails: string[], ignoreId?: string) {
    return this.repository.find({
      where: {
        email: In(emails),
        ...(ignoreId && {
          emailId: Not(ignoreId),
        }),
      },
    });
  }

  async findOneByEmail(email: string, ignoreId?: string) {
    return this.repository.findOne({
      where: {
        email,
        ...(ignoreId && {
          emailId: Not(ignoreId),
        }),
      },
    });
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
    const repository = manager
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
    const repository = manager
      ? manager.getRepository(EmailEntity)
      : this.repository;

    await repository.softDelete({ emailId: In(emailIds) });
  }

  async restore(email: EmailEntity) {
    email.deletedAt = null;
    return this.repository.save(email);
  }

  // Bulk contact import: one INSERT per chunk. Rows whose email is already
  // active on any contact are left out (see UQ_ACTIVE_EMAILS_EMAIL).
  // Returns the emails that were inserted, lowercased.
  async insertManyIgnoringDuplicates(
    emails: EmailImport[],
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
}
