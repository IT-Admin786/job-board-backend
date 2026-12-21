import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

import { FindContactEmploymentHistoryDto } from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import {
  ContactEmploymentHistoryCreate,
  ContactEmploymentHistoryImport,
  ContactEmploymentHistoryUpdate,
} from '@/auth/contact-employment-histories/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { hasValue, paginate } from '@/shared/utils';

@Injectable()
export class ContactEmploymentHistoryRepository {
  constructor(
    @InjectRepository(ContactEmploymentHistoryEntity, 'postgres')
    private readonly repository: Repository<ContactEmploymentHistoryEntity>,
  ) {}

  async findAll(dto: FindContactEmploymentHistoryDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'contactEmploymentHistory',
    );

    if (hasValue(dto.contactId)) {
      queryBuilder.andWhere('contactEmploymentHistory.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect([
        'contactEmploymentHistory.createdAt',
        'contactEmploymentHistory.updatedAt',
      ])
      .orderBy('contactEmploymentHistory.fromDate', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(contactEmploymentHistoryId: string) {
    return this.repository
      .createQueryBuilder('contactEmploymentHistory')
      .addSelect([
        'contactEmploymentHistory.createdAt',
        'contactEmploymentHistory.updatedAt',
      ])
      .where(
        'contactEmploymentHistory.contactEmploymentHistoryId = :contactEmploymentHistoryId',
        { contactEmploymentHistoryId },
      )
      .getOne();
  }

  findAllForContact(contactId: string) {
    return this.repository.find({ where: { contactId } });
  }

  // Ordered copy of findAllForContact for the bulk endpoints, so
  // ResumeService's existing query stays unchanged.
  findAllForContactOrdered(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, contactEmploymentHistoryIds: string[]) {
    return this.repository.find({
      where: {
        contactId,
        contactEmploymentHistoryId: In(contactEmploymentHistoryIds),
      },
    });
  }

  build(dto: ContactEmploymentHistoryCreate) {
    return this.repository.create(dto);
  }

  assign(
    employmentHistory: ContactEmploymentHistoryEntity,
    dto: ContactEmploymentHistoryUpdate,
  ) {
    return this.repository.merge(employmentHistory, dto);
  }

  // A single save() of the whole array runs in one transaction.
  saveMany(employmentHistories: ContactEmploymentHistoryEntity[]) {
    return this.repository.save(employmentHistories);
  }

  deleteMany(contactEmploymentHistoryIds: string[]) {
    return this.repository.softDelete({
      contactEmploymentHistoryId: In(contactEmploymentHistoryIds),
    });
  }

  async create(dto: ContactEmploymentHistoryCreate) {
    const newEmploymentHistory = this.repository.create(dto);
    return this.repository.save(newEmploymentHistory);
  }

  // Runs work in one transaction holding a write lock on the row, so an
  // overlapping update waits and then sees the committed row: each update is
  // checked against, and merged into, the state it commits over. The row is
  // null when it doesn't exist.
  withLockedEmploymentHistory<T>(
    contactEmploymentHistoryId: string,
    work: (
      employmentHistory: ContactEmploymentHistoryEntity | null,
      manager: EntityManager,
    ) => Promise<T>,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      const employmentHistory = await manager
        .getRepository(ContactEmploymentHistoryEntity)
        .createQueryBuilder('contactEmploymentHistory')
        .addSelect('contactEmploymentHistory.updatedAt')
        .where(
          'contactEmploymentHistory.contactEmploymentHistoryId = :contactEmploymentHistoryId',
          { contactEmploymentHistoryId },
        )
        .setLock('pessimistic_write')
        .getOne();

      return work(employmentHistory, manager);
    });
  }

  // In the caller's transaction, which holds the row's lock (see
  // withLockedEmploymentHistory()).
  update(
    employmentHistory: ContactEmploymentHistoryEntity,
    dto: ContactEmploymentHistoryUpdate,
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(ContactEmploymentHistoryEntity);

    repository.merge(employmentHistory, dto);
    // updatedAt is loaded for the version check only. save() compares against
    // a reload that skips select: false columns, so a loaded updatedAt would
    // be written back as-is and the version would never move. Without it the
    // column refreshes itself and save() returns the new value.
    Reflect.deleteProperty(employmentHistory, 'updatedAt');

    return repository.save(employmentHistory);
  }

  async delete(contactEmploymentHistoryId: string) {
    return this.repository.softDelete({ contactEmploymentHistoryId });
  }

  // Single multi-row INSERT for every new employment-history row at once
  // (see ResumeService.syncEmploymentHistories). No ON CONFLICT clause is
  // needed here — this table has no unique constraint of its own; duplicate
  // prevention is entirely the caller's responsibility (it filters the list
  // against existing rows before calling this).
  async bulkCreate(
    data: Partial<ContactEmploymentHistoryEntity>[],
  ): Promise<void> {
    if (data.length === 0) {
      return;
    }

    await this.repository.insert(data);
  }

  // ====== Bulk contact import ======

  findAllByContactIds(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactEmploymentHistoryEntity)
      .findBy({ contactId: In(contactIds) });
  }

  // One INSERT per chunk of rows.
  async insertMany(
    rows: ContactEmploymentHistoryImport[],
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(ContactEmploymentHistoryEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }
}
