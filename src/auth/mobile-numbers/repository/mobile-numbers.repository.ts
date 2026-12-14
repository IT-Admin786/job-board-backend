import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindMobileNumberDto } from '@/auth/mobile-numbers/dto';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import {
  MobileNumberCreate,
  MobileNumberImportRow,
  MobileNumberUpdate,
} from '@/auth/mobile-numbers/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import {
  applyBooleanQueryFilter,
  chunk,
  paginate,
  pickPrimaries,
} from '@/shared/utils';

@Injectable()
export class MobileNumberRepository {
  constructor(
    @InjectRepository(MobileNumberEntity, 'postgres')
    private readonly repository: Repository<MobileNumberEntity>,
  ) {}

  async findAll(dto: FindMobileNumberDto) {
    const queryBuilder = this.repository.createQueryBuilder('mobiles');

    if (dto.contactId !== undefined) {
      queryBuilder.andWhere('mobiles.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.mobileType !== undefined) {
      queryBuilder.andWhere('mobiles.mobileType = :mobileType', {
        mobileType: dto.mobileType,
      });
    }

    applyBooleanQueryFilter(
      queryBuilder,
      'mobiles.verifiedAt IS NOT NULL',
      'mobiles.verifiedAt IS NULL',
      dto.verified,
    );

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findById(mobileId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { mobileId },
      withDeleted,
    });
  }

  // Runs the work in one transaction.
  transaction<T>(work: (manager: EntityManager) => Promise<T>) {
    return this.repository.manager.transaction(work);
  }

  // The mobile number's row, locked until the transaction ends.
  findByIdForUpdate(
    mobileId: string,
    manager: EntityManager,
    withDeleted: boolean = false,
  ) {
    return manager.findOne(MobileNumberEntity, {
      where: { mobileId },
      lock: { mode: 'pessimistic_write' },
      withDeleted,
    });
  }

  async exists(mobile: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        mobile,
        ...(ignoreId !== undefined && {
          mobileId: Not(ignoreId),
        }),
      },
    });
  }

  async existsMany(
    mobiles: string[],
    ignoreId?: string,
    manager?: EntityManager,
  ) {
    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    return repository.find({
      where: {
        mobile: In(mobiles),
        ...(ignoreId !== undefined && {
          mobileId: Not(ignoreId),
        }),
      },
    });
  }

  async findOneByMobile(mobile: string, ignoreId?: string) {
    return this.repository.findOne({
      where: {
        mobile,
        ...(ignoreId !== undefined && {
          mobileId: Not(ignoreId),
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

  findManyForContact(
    contactId: string,
    mobileIds: string[],
    manager?: EntityManager,
  ) {
    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    return repository.find({
      where: { contactId, mobileId: In(mobileIds) },
    });
  }

  findActiveByMobiles(
    mobiles: string[],
    ignoreIds: string[] = [],
    manager?: EntityManager,
  ) {
    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    return repository.find({
      where: {
        mobile: In(mobiles),
        ...(ignoreIds.length > 0 && { mobileId: Not(In(ignoreIds)) }),
      },
    });
  }

  // Runs in the caller's transaction, so either every row is written or none
  // are.
  saveMany(mobiles: MobileNumberEntity[], manager: EntityManager) {
    return manager.save(mobiles);
  }

  build(dto: MobileNumberCreate) {
    return this.repository.create(dto);
  }

  async create(dto: MobileNumberCreate, manager: EntityManager) {
    const repository = manager.getRepository(MobileNumberEntity);
    const newMobileNumber = repository.create(dto);
    return await repository.save(newMobileNumber);
  }

  async createMany(mobilesDto: MobileNumberCreate[], manager?: EntityManager) {
    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    const newMobileNumbers: MobileNumberEntity[] = [];
    for (const mobile of mobilesDto) {
      newMobileNumbers.push(repository.create(mobile));
    }
    return await repository.save(newMobileNumbers);
  }

  async update(
    mobile: MobileNumberEntity,
    dto: MobileNumberUpdate,
    manager: EntityManager,
  ) {
    const repository = manager.getRepository(MobileNumberEntity);
    repository.merge(mobile, dto);
    return repository.save(mobile);
  }

  async delete(mobile: MobileNumberEntity, manager: EntityManager) {
    mobile.deletedAt = new Date();
    return manager.save(mobile);
  }

  // Given a contactId, only that contact's rows are deleted: a number moved
  // to another contact meanwhile is left alone.
  async deleteMany(
    mobileIds: string[],
    manager?: EntityManager,
    contactId?: string,
  ) {
    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    await repository.softDelete({
      mobileId: In(mobileIds),
      ...(contactId !== undefined && { contactId }),
    });
  }

  async restore(mobile: MobileNumberEntity, manager: EntityManager) {
    mobile.deletedAt = null;
    return manager.save(mobile);
  }

  // ====== Primary mobile number ======

  // The contacts of the given mobile numbers, soft-deleted ones included.
  async findContactIds(mobileIds: string[], manager?: EntityManager) {
    if (mobileIds.length === 0) {
      return [];
    }

    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    const mobiles = await repository.find({
      select: { mobileId: true, contactId: true },
      where: { mobileId: In(mobileIds) },
      withDeleted: true,
    });

    return mobiles.map(({ contactId }) => contactId);
  }

  // Which of the given contacts have an active mobile number.
  async findContactIdsWithMobiles(
    contactIds: string[],
    manager?: EntityManager,
  ) {
    const withMobiles = new Set<string>();
    if (contactIds.length === 0) {
      return withMobiles;
    }

    const repository =
      manager !== undefined
        ? manager.getRepository(MobileNumberEntity)
        : this.repository;

    for (const ids of chunk(contactIds, BULK_INSERT_CHUNK_SIZE)) {
      const rows = await repository.find({
        select: { mobile: true, contactId: true },
        where: { contactId: In(ids) },
      });

      for (const { contactId } of rows) {
        withMobiles.add(contactId);
      }
    }

    return withMobiles;
  }

  // Re-picks each contact's primary mobile number from its active ones (see
  // pickPrimaries()). Runs in the given transaction, or its own. locked: the
  // caller's transaction already holds the contacts' locks (lockContacts()).
  async syncPrimary(
    contactIds: string[],
    manager?: EntityManager,
    { locked = false } = {},
  ) {
    const uniqueIds = [...new Set(contactIds)];
    if (uniqueIds.length === 0) {
      return;
    }

    if (manager !== undefined) {
      return this.syncPrimaryInTransaction(uniqueIds, manager, locked);
    }

    return this.repository.manager.transaction((transactionManager) =>
      this.syncPrimaryInTransaction(uniqueIds, transactionManager, locked),
    );
  }

  // Makes the mobile number its contact's primary in place of the current
  // one. The caller holds the contact's lock (lockContacts()).
  async makePrimary(mobile: MobileNumberEntity, manager: EntityManager) {
    const repository = manager.getRepository(MobileNumberEntity);

    await repository.update(
      { contactId: mobile.contactId, isPrimary: true },
      { isPrimary: false },
    );
    await repository.update({ mobileId: mobile.mobileId }, { isPrimary: true });
  }

  // Bulk contact import: one INSERT per chunk. Rows whose mobile is already
  // active on any contact are left out (see UQ_ACTIVE_MOBILE_NUMBERS_MOBILE).
  // Returns the mobiles that were inserted.
  async insertManyIgnoringDuplicates(
    mobiles: MobileNumberImportRow[],
    manager: EntityManager,
  ) {
    const inserted = new Set<string>();

    for (const rows of chunk(mobiles, BULK_INSERT_CHUNK_SIZE)) {
      const result = await manager
        .createQueryBuilder()
        .insert()
        .into(MobileNumberEntity)
        .values(rows)
        .orIgnore()
        .returning(['mobile'])
        .execute();

      for (const row of result.raw as Pick<MobileNumberEntity, 'mobile'>[]) {
        inserted.add(row.mobile);
      }
    }

    return inserted;
  }

  // ====== Helper functions ======

  // Locks the contacts' rows, in a fixed order so two transactions locking
  // the same contacts can't deadlock. Every write to a contact's mobile
  // numbers takes its lock first, so they run one after another. Returns the
  // contacts found, soft-deleted ones included with their deletedAt.
  lockContacts(contactIds: string[], manager: EntityManager) {
    return manager.find(ContactEntity, {
      select: { contactId: true, deletedAt: true },
      where: { contactId: In([...new Set(contactIds)]) },
      order: { contactId: 'ASC' },
      lock: { mode: 'pessimistic_write' },
      withDeleted: true,
    });
  }

  private async syncPrimaryInTransaction(
    contactIds: string[],
    manager: EntityManager,
    locked: boolean,
  ) {
    const repository = manager.getRepository(MobileNumberEntity);

    for (const ids of chunk(contactIds, BULK_INSERT_CHUNK_SIZE)) {
      if (!locked) {
        await this.lockContacts(ids, manager);
      }

      const mobiles = await repository.find({
        where: { contactId: In(ids) },
      });

      const contactPrimaryMobiles = pickPrimaries(mobiles);
      const primaryMobiles = [...contactPrimaryMobiles.values()];
      const primaryIds = primaryMobiles.map(({ mobileId }) => mobileId);

      // Cleared first, since the unique index allows one primary per contact
      // at any moment. update() doesn't skip soft-deleted rows, so a deleted
      // primary is cleared too and can't clash when it's restored.
      await repository.update(
        {
          contactId: In(ids),
          isPrimary: true,
          ...(primaryIds.length > 0 && { mobileId: Not(In(primaryIds)) }),
        },
        { isPrimary: false },
      );

      if (primaryIds.length > 0) {
        await repository.update(
          { mobileId: In(primaryIds), isPrimary: false },
          { isPrimary: true },
        );
      }
    }
  }
}
