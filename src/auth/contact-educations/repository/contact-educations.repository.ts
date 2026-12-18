import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { FindContactEducationDto } from '@/auth/contact-educations/dto';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import {
  ContactEducationCreate,
  ContactEducationImport,
  ContactEducationUpdate,
} from '@/auth/contact-educations/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { hasValue, paginate } from '@/shared/utils';

@Injectable()
export class ContactEducationRepository {
  constructor(
    @InjectRepository(ContactEducationEntity, 'postgres')
    private readonly repository: Repository<ContactEducationEntity>,
  ) {}

  async findAll(dto: FindContactEducationDto) {
    const queryBuilder = this.repository.createQueryBuilder('contactEducation');

    if (hasValue(dto.contactId)) {
      queryBuilder.andWhere('contactEducation.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect('contactEducation.createdAt')
      .orderBy('contactEducation.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(contactEducationId: string) {
    return this.repository.findOne({ where: { contactEducationId } });
  }

  // The UQ_CONTACT_CURRENTLY_WORKING partial index isn't limited to live
  // rows, so soft-deleted rows are checked too.
  findCurrentlyPursuing(contactId: string, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('contactEducation')
      .withDeleted()
      .where('contactEducation.contactId = :contactId', { contactId })
      .andWhere('contactEducation.isCurrentlyPersuing = true');

    if (hasValue(ignoreId)) {
      queryBuilder.andWhere(
        'contactEducation.contactEducationId != :ignoreId',
        { ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  findAllForContact(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, contactEducationIds: string[]) {
    return this.repository.find({
      where: { contactId, contactEducationId: In(contactEducationIds) },
    });
  }

  // Includes soft-deleted rows for the same reason as findCurrentlyPursuing.
  findCurrentlyPursuingExcept(contactId: string, ignoreIds: string[]) {
    return this.repository.findOne({
      where: {
        contactId,
        isCurrentlyPersuing: true,
        ...(ignoreIds.length > 0 && { contactEducationId: Not(In(ignoreIds)) }),
      },
      withDeleted: true,
    });
  }

  build(dto: ContactEducationCreate) {
    return this.repository.create(dto);
  }

  assign(education: ContactEducationEntity, dto: ContactEducationUpdate) {
    return this.repository.merge(education, dto);
  }

  // A single save() of the whole array runs in one transaction.
  saveMany(educations: ContactEducationEntity[]) {
    return this.repository.save(educations);
  }

  async create(dto: ContactEducationCreate) {
    const newEducation = this.repository.create(dto);
    return this.repository.save(newEducation);
  }

  async update(education: ContactEducationEntity, dto: ContactEducationUpdate) {
    this.repository.merge(education, dto);
    return this.repository.save(education);
  }

  // Clears the currently-pursuing flag first so the soft-deleted row doesn't
  // keep holding the partial unique index.
  // Same as delete(), for several rows in one transaction.
  deleteMany(contactEducationIds: string[]) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactEducationEntity);
      const where = { contactEducationId: In(contactEducationIds) };

      await repository.update(where, { isCurrentlyPersuing: null });
      await repository.softDelete(where);
    });
  }

  async delete(contactEducationId: string) {
    await this.repository.update(
      { contactEducationId },
      { isCurrentlyPersuing: null },
    );

    return this.repository.softDelete({ contactEducationId });
  }

  // ====== Bulk contact import ======

  // Rows of the given contacts, soft-deleted ones included.
  findAllByContactIdsWithDeleted(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactEducationEntity)
      .createQueryBuilder('contactEducation')
      .withDeleted()
      .addSelect('contactEducation.deletedAt')
      .where('contactEducation.contactId IN (:...contactIds)', { contactIds })
      .getMany();
  }

  // One INSERT per chunk of rows.
  async insertMany(rows: ContactEducationImport[], manager: EntityManager) {
    const repository = manager.getRepository(ContactEducationEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }
}
