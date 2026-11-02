import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DeepPartial, EntityManager, In, Repository } from 'typeorm';

import { FindContactReferenceDto } from '@/auth/contact-references/dto';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import {
  ContactReferenceCreate,
  ContactReferenceFindDuplicates,
  ContactReferenceUpdate,
} from '@/auth/contact-references/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { paginate } from '@/shared/utils';

@Injectable()
export class ContactReferenceRepository {
  constructor(
    @InjectRepository(ContactReferenceEntity, 'postgres')
    private readonly repository: Repository<ContactReferenceEntity>,
  ) {}

  async findAll(dto: FindContactReferenceDto) {
    const queryBuilder = this.repository.createQueryBuilder('contactReference');

    if (dto.contactId) {
      queryBuilder.andWhere('contactReference.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect('contactReference.createdAt')
      .orderBy('contactReference.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(contactReferenceId: string) {
    return this.repository.findOne({ where: { contactReferenceId } });
  }

  // Includes soft-deleted rows: the (contact_id, email) and
  // (contact_id, mobile) unique indexes aren't partial, so a deleted
  // reference still holds its email and mobile.
  findDuplicates(dto: ContactReferenceFindDuplicates, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('contactReference')
      .withDeleted()
      .addSelect('contactReference.deletedAt')
      .where('contactReference.contactId = :contactId', {
        contactId: dto.contactId,
      })
      .andWhere(
        new Brackets((qb) => {
          qb.where('1 = 0');

          if (dto.email) {
            qb.orWhere('contactReference.email = :email', {
              email: dto.email,
            });
          }

          if (dto.mobile) {
            qb.orWhere('contactReference.mobile = :mobile', {
              mobile: dto.mobile,
            });
          }
        }),
      );

    if (ignoreId) {
      queryBuilder.andWhere(
        'contactReference.contactReferenceId != :ignoreId',
        { ignoreId },
      );
    }

    return queryBuilder.getMany();
  }

  findAllForContact(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, contactReferenceIds: string[]) {
    return this.repository.find({
      where: { contactId, contactReferenceId: In(contactReferenceIds) },
    });
  }

  // Live and soft-deleted rows of the contact holding any of the given
  // emails or mobiles, for the same reason as findDuplicates.
  findHoldersOfEmailsOrMobiles(
    contactId: string,
    emails: string[],
    mobiles: string[],
  ) {
    return this.repository
      .createQueryBuilder('contactReference')
      .withDeleted()
      .addSelect('contactReference.deletedAt')
      .where('contactReference.contactId = :contactId', { contactId })
      .andWhere(
        new Brackets((qb) => {
          qb.where('contactReference.email IN (:...emails)', {
            emails,
          }).orWhere('contactReference.mobile IN (:...mobiles)', { mobiles });
        }),
      )
      .getMany();
  }

  build(dto: ContactReferenceCreate) {
    return this.repository.create(dto);
  }

  assign(reference: ContactReferenceEntity, dto: ContactReferenceUpdate) {
    return this.repository.merge(reference, dto);
  }

  // Restoring and saving share one transaction, so restored rows and the
  // rest of the batch are written together or not at all.
  saveMany(references: ContactReferenceEntity[], restoreIds: string[] = []) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactReferenceEntity);

      if (restoreIds.length > 0) {
        await repository.restore({ contactReferenceId: In(restoreIds) });
      }

      return repository.save(references);
    });
  }

  deleteMany(contactReferenceIds: string[]) {
    return this.repository.softDelete({
      contactReferenceId: In(contactReferenceIds),
    });
  }

  async create(dto: ContactReferenceCreate) {
    const newReference = this.repository.create(dto);
    return this.repository.save(newReference);
  }

  async update(reference: ContactReferenceEntity, dto: ContactReferenceUpdate) {
    this.repository.merge(reference, dto);
    return this.repository.save(reference);
  }

  restore(contactReferenceId: string) {
    return this.repository.restore({ contactReferenceId });
  }

  async delete(contactReferenceId: string) {
    return this.repository.softDelete({ contactReferenceId });
  }

  // ====== Bulk contact import ======

  // Rows of the given contacts, soft-deleted ones included.
  findAllByContactIdsWithDeleted(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactReferenceEntity)
      .createQueryBuilder('contactReference')
      .withDeleted()
      .addSelect('contactReference.deletedAt')
      .where('contactReference.contactId IN (:...contactIds)', { contactIds })
      .getMany();
  }

  // One INSERT per chunk of rows.
  async insertMany(
    rows: DeepPartial<ContactReferenceEntity>[],
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(ContactReferenceEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }

  // Saves rows changed and restored by the import.
  restoreMany(rows: ContactReferenceEntity[], manager: EntityManager) {
    return manager
      .getRepository(ContactReferenceEntity)
      .save(rows, { chunk: BULK_INSERT_CHUNK_SIZE });
  }
}
