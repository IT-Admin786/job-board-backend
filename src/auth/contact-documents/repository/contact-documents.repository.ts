import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';

import { FindContactDocumentDto } from '@/auth/contact-documents/dto';
import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactDocumentCreate } from '@/auth/contact-documents/types';
import {
  ContactDocumentFilterTypeEnum,
  ContactDocumentTypeEnum,
} from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ContactDocumentRepository {
  constructor(
    @InjectRepository(ContactDocumentEntity, 'postgres')
    private readonly repository: Repository<ContactDocumentEntity>,
  ) {}

  async findAll(contactId: string, dto: FindContactDocumentDto) {
    const queryBuilder = this.ownedBy(contactId)
      .orderBy('document.type', 'ASC')
      .addOrderBy('document.createdAt', 'DESC');

    if (dto.type && dto.type !== ContactDocumentFilterTypeEnum.ALL) {
      queryBuilder.andWhere('document.type = :type', { type: dto.type });
    }

    if (dto.search) {
      queryBuilder.andWhere('document.fileName ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Includes fileUrl (hidden by default) - only for the download route.
  async findById(
    contactId: string,
    contactDocumentId: string,
    withFileUrl = false,
  ) {
    const queryBuilder = this.ownedBy(contactId).andWhere(
      'document.contactDocumentId = :contactDocumentId',
      { contactDocumentId },
    );

    if (withFileUrl) {
      queryBuilder.addSelect('document.fileUrl');
    }

    return queryBuilder.getOne();
  }

  // With fileUrl - only used to copy the file into a job application.
  async findPrimaryResume(contactId: string) {
    return this.ownedBy(contactId)
      .addSelect('document.fileUrl')
      .andWhere('document.type = :type', {
        type: ContactDocumentTypeEnum.RESUME,
      })
      .andWhere('document.isPrimary = true')
      .getOne();
  }

  async createMany(inputs: ContactDocumentCreate[]) {
    return this.repository.save(this.repository.create(inputs));
  }

  // Unsets the current primary resume and saves the new one as primary in one
  // transaction, so the candidate never ends up with zero or two primary.
  async replacePrimaryResume(input: ContactDocumentCreate) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactDocumentEntity);

      await repository.update(
        {
          contactId: input.contactId,
          type: ContactDocumentTypeEnum.RESUME,
          isPrimary: true,
        },
        { isPrimary: false },
      );

      return repository.save(repository.create({ ...input, isPrimary: true }));
    });
  }

  async setPrimaryResume(document: ContactDocumentEntity) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactDocumentEntity);

      await repository.update(
        {
          contactId: document.contactId,
          type: ContactDocumentTypeEnum.RESUME,
          isPrimary: true,
        },
        { isPrimary: false },
      );
      await repository.update(document.contactDocumentId, { isPrimary: true });

      return { ...document, isPrimary: true };
    });
  }

  // Soft delete only: the stored file is kept. A deleted resume also stops
  // being the primary one.
  async softDelete(contactDocumentId: string) {
    await this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactDocumentEntity);

      await repository.update(contactDocumentId, { isPrimary: false });
      await repository.softDelete(contactDocumentId);
    });
  }

  // Every query goes through here, so a candidate can never reach another
  // candidate's documents.
  private ownedBy(
    contactId: string,
  ): SelectQueryBuilder<ContactDocumentEntity> {
    return (
      this.repository
        .createQueryBuilder('document')
        // BaseEntity hides createdAt by default; it is the upload date here.
        .addSelect('document.createdAt')
        .where('document.contactId = :contactId', { contactId })
    );
  }
}
