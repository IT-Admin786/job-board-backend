import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { FindEmailDto } from '@/auth/emails/dto';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailCreate, EmailUpdate } from '@/auth/emails/types';
import { applyBooleanQueryFilter, paginate } from '@/shared/utils';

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
}
