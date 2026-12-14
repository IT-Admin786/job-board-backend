import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateManyMobileNumberDto,
  CreateMobileNumberDto,
  DeleteManyMobileNumbersDto,
  FindMobileNumberDto,
  UpdateMobileNumberDto,
  UpsertManyMobileNumbersDto,
} from '@/auth/mobile-numbers/dto';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';
import {
  MobileNumberImport,
  MobileNumberImportRow,
} from '@/auth/mobile-numbers/types';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';

// checked: the caller already checked the numbers aren't used.
type CreateMobilesOptions = {
  syncPrimary?: boolean;
  hasMobiles?: boolean;
  checked?: boolean;
};
// contactId: only that contact's rows are deleted.
type DeleteMobilesOptions = { syncPrimary?: boolean; contactId?: string };

@Injectable()
export class MobileNumbersService {
  constructor(
    private readonly mobileNumberRepository: MobileNumberRepository,
  ) {}

  async findAll(dto: FindMobileNumberDto) {
    const [mobileNumbers, total] =
      await this.mobileNumberRepository.findAll(dto);

    return {
      data: mobileNumbers,
      total,
    };
  }

  async findById(mobileNumberId: string) {
    const mobileNumber =
      await this.mobileNumberRepository.findById(mobileNumberId);

    if (mobileNumber === null) {
      throw new NotFoundException('Mobile-number not found');
    }

    return mobileNumber;
  }

  async create(dto: CreateMobileNumberDto) {
    await this.checkExistingMobileNumber(dto.mobile);

    const verifiedAt = dto.verified ? new Date() : null;
    const contactId = dto.contactId.toLowerCase();

    const mobileNumber = await this.inContactLock(
      [contactId],
      async (manager, activeIds) => {
        if (!activeIds.has(contactId)) {
          throw new NotFoundException('Contact not found');
        }

        const created = await this.mobileNumberRepository.create(
          { ...dto, contactId, verifiedAt },
          manager,
        );
        await this.mobileNumberRepository.syncPrimary([contactId], manager, {
          locked: true,
        });
        return created;
      },
    );

    return this.findById(mobileNumber.mobileId);
  }

  async createMany(
    dto: CreateManyMobileNumberDto,
    manager?: EntityManager,
    // hasMobiles: given by a caller that already knows, to skip the read.
    {
      syncPrimary = true,
      hasMobiles,
      checked = false,
    }: CreateMobilesOptions = {},
  ) {
    if (!checked) {
      await this.checkExistingMobileNumbers(dto.mobiles, undefined, manager);
    }

    const verifiedAt = dto.verified ? new Date() : null;
    const isFirstMobile = !(
      hasMobiles ?? (await this.hasMobiles(dto.contactId, manager))
    );

    // The rows share one created_at, so syncPrimary() can't tell which came
    // first - the first one is marked as the primary of a new contact here.
    const phonesDto = dto.mobiles.map((mobile, index) => ({
      contactId: dto.contactId,
      verifiedAt,
      mobile,
      isPrimary: isFirstMobile && index === 0,
    }));

    const mobiles = await this.mobileNumberRepository.createMany(
      phonesDto,
      manager,
    );
    if (syncPrimary) {
      await this.syncPrimary(dto.contactId, manager);
    }

    return mobiles;
  }

  // A move to another contact (dto.contactId) locks both contacts, so it
  // can't interleave with a write to either contact's mobile numbers.
  async update(mobileNumberId: string, dto: UpdateMobileNumberDto) {
    const mobileNumber = await this.findById(mobileNumberId);

    if (dto.mobile !== undefined && dto.mobile !== mobileNumber.mobile) {
      await this.checkExistingMobileNumber(dto.mobile, mobileNumberId);
    }

    // Lowercased as Postgres returns uuids, so either casing is the same
    // contact.
    const targetId = (dto.contactId ?? mobileNumber.contactId).toLowerCase();
    const isMove = targetId !== mobileNumber.contactId;
    const contactIds = [mobileNumber.contactId, targetId];

    await this.inContactLock(contactIds, async (manager, activeIds) => {
      if (!activeIds.has(targetId)) {
        throw new NotFoundException('Contact not found');
      }

      const current = await this.lockOwnedMobile(
        mobileNumberId,
        mobileNumber.contactId,
        manager,
      );
      let verifiedAt = current.verifiedAt;

      if (dto.verified === true && current.verifiedAt === null) {
        verifiedAt = new Date();
      } else if (dto.verified === false) {
        verifiedAt = null;
      }

      await this.mobileNumberRepository.update(
        current,
        {
          ...dto,
          contactId: targetId,
          verifiedAt,
          // Moved to another contact, it would clash with that contact's
          // primary.
          isPrimary: isMove ? false : current.isPrimary,
        },
        manager,
      );
      await this.mobileNumberRepository.syncPrimary(contactIds, manager, {
        locked: true,
      });
    });

    return this.findById(mobileNumberId);
  }

  // Only a verified mobile number can be made primary, the same as when it's
  // picked automatically (see pickPrimaries()).
  async setPrimary(mobileNumberId: string) {
    const mobileNumber = await this.findById(mobileNumberId);

    await this.inContactLock([mobileNumber.contactId], async (manager) => {
      const current = await this.lockOwnedMobile(
        mobileNumberId,
        mobileNumber.contactId,
        manager,
      );

      if (current.verifiedAt === null) {
        throw new BadRequestException(
          'Only a verified mobile number can be the primary mobile number',
        );
      }

      if (!current.isPrimary) {
        await this.mobileNumberRepository.makePrimary(current, manager);
      }
    });

    return this.findById(mobileNumberId);
  }

  async delete(mobileNumberId: string) {
    const { contactId } = await this.findById(mobileNumberId);

    return this.inContactLock([contactId], async (manager) => {
      const current = await this.lockOwnedMobile(
        mobileNumberId,
        contactId,
        manager,
      );
      const deletedMobileNumber = await this.mobileNumberRepository.delete(
        current,
        manager,
      );
      await this.mobileNumberRepository.syncPrimary([contactId], manager, {
        locked: true,
      });

      return deletedMobileNumber;
    });
  }

  async deleteMany(
    mobileIds: string[],
    manager?: EntityManager,
    { syncPrimary = true, contactId }: DeleteMobilesOptions = {},
  ) {
    const contactIds = syncPrimary
      ? await this.mobileNumberRepository.findContactIds(mobileIds, manager)
      : [];

    await this.mobileNumberRepository.deleteMany(mobileIds, manager, contactId);
    if (syncPrimary) {
      await this.mobileNumberRepository.syncPrimary(contactIds, manager);
    }
  }

  // locked: the caller's transaction already holds the contact's lock.
  syncPrimary(
    contactId: string,
    manager?: EntityManager,
    { locked = false } = {},
  ) {
    return this.mobileNumberRepository.syncPrimary([contactId], manager, {
      locked,
    });
  }

  // Creates rows without a mobileId and updates rows with one, all in one
  // transaction. Changing a number clears its verification.
  async upsertMany(dto: UpsertManyMobileNumbersDto) {
    // Lowercased as Postgres returns uuids, so the locked row matches it.
    const contactId = dto.contactId.toLowerCase();
    const { mobiles } = dto;
    await this.checkContactExists(contactId);

    const mobileIds: string[] = [];
    const mobilesArray: string[] = [];

    for (const mobile of mobiles) {
      // A null mobileId, like an omitted one, means a new mobile number.
      if (mobile.mobileId != null) {
        mobileIds.push(mobile.mobileId);
      }
      mobilesArray.push(mobile.mobile);
    }

    // Under the contact's lock, a concurrent replace, move or restore of its
    // mobile numbers runs entirely before or after this. The check above
    // only rejects early: the contact may be deleted before the lock, so it
    // is checked again under it, before anything is read or written.
    await this.inContactLock([contactId], async (manager, activeIds) => {
      if (!activeIds.has(contactId)) {
        throw new NotFoundException('Contact not found');
      }

      const existingMobiles = await this.findMobilesForContact(
        contactId,
        mobileIds,
        manager,
      );

      await this.checkExistingMobilesExcept(mobilesArray, mobileIds, manager);

      const existingMobilesById = new Map(
        existingMobiles.map((mobile) => [mobile.mobileId, mobile]),
      );

      // Same as createMany(): the first new mobile number of a contact
      // without any is its primary.
      let isFirstMobile = !(await this.hasMobiles(contactId, manager));

      const entities = mobiles.map(
        ({ mobileId, mobile, mobileType, verified }) => {
          let existingMobile: MobileNumberEntity | undefined;
          if (mobileId != null) {
            existingMobile = existingMobilesById.get(mobileId);
          }
          const verifiedAt =
            verified === true
              ? (existingMobile?.verifiedAt ?? new Date())
              : null;

          if (existingMobile === undefined) {
            const isPrimary = isFirstMobile;
            isFirstMobile = false;

            return this.mobileNumberRepository.build({
              contactId,
              mobile,
              mobileType,
              verifiedAt,
              isPrimary,
            });
          }

          existingMobile.mobile = mobile;
          existingMobile.mobileType = mobileType ?? existingMobile.mobileType;
          existingMobile.verifiedAt = verifiedAt;

          return existingMobile;
        },
      );

      await this.mobileNumberRepository.saveMany(entities, manager);
      await this.mobileNumberRepository.syncPrimary([contactId], manager, {
        locked: true,
      });
    });

    return this.mobileNumberRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    mobileIds,
  }: DeleteManyMobileNumbersDto) {
    await this.inContactLock([contactId], async (manager) => {
      await this.findMobilesForContact(contactId, mobileIds, manager);

      await this.mobileNumberRepository.deleteMany(
        mobileIds,
        manager,
        contactId,
      );
      await this.mobileNumberRepository.syncPrimary([contactId], manager, {
        locked: true,
      });
    });
  }

  async restore(mobileNumberId: string) {
    const mobileNumber = await this.mobileNumberRepository.findById(
      mobileNumberId,
      true,
    );

    if (mobileNumber === null) {
      throw new NotFoundException('Mobile-number not found');
    }

    const { contactId } = mobileNumber;
    await this.inContactLock([contactId], async (manager, activeIds) => {
      // A mobile of a deleted contact stays deleted with it.
      if (!activeIds.has(contactId)) {
        throw new NotFoundException('Contact not found');
      }

      const current = await this.lockOwnedMobile(
        mobileNumberId,
        contactId,
        manager,
        true,
      );

      await this.mobileNumberRepository.restore(current, manager);
      await this.mobileNumberRepository.syncPrimary([contactId], manager, {
        locked: true,
      });
    });

    return this.findById(mobileNumberId);
  }

  // Bulk contact import (see ContactsImporter). A mobile number repeated for the
  // contact in the file, or already used by any contact, is skipped with the
  // reason.
  async importMany(
    rows: MobileNumberImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    const skipped: ImportSkippedRow[] = [];
    const seen = new Set<string>();
    const newRows: MobileNumberImport[] = [];
    const newRowIndexes: number[] = [];

    for (const [index, row] of rows.entries()) {
      const key = row.mobile;

      if (seen.has(key)) {
        skipped.push({
          index,
          message: `An earlier row already adds ${row.mobile} for this contact.`,
        });
      } else {
        newRows.push(row);
        newRowIndexes.push(index);
      }

      seen.add(key);
    }

    // Same as createMany(): the first mobile number of a contact without any
    // is its primary.
    const contactIds = [...new Set(newRows.map(({ contactId }) => contactId))];
    const insertRows: MobileNumberImportRow[] = [];

    // Locked before they're read and written, as every other write does.
    if (contactIds.length > 0) {
      await this.mobileNumberRepository.lockContacts(contactIds, manager);
    }

    const contactsWithMobiles =
      await this.mobileNumberRepository.findContactIdsWithMobiles(
        contactIds,
        manager,
      );
    const contactsWithPrimary = new Set<string>();

    for (const row of newRows) {
      const isPrimary =
        !contactsWithMobiles.has(row.contactId) &&
        !contactsWithPrimary.has(row.contactId);
      if (isPrimary) {
        contactsWithPrimary.add(row.contactId);
      }

      insertRows.push({ ...row, isPrimary });
    }

    const inserted =
      await this.mobileNumberRepository.insertManyIgnoringDuplicates(
        insertRows,
        manager,
      );
    await this.mobileNumberRepository.syncPrimary(contactIds, manager, {
      locked: true,
    });

    for (const [position, row] of newRows.entries()) {
      if (!inserted.has(row.mobile)) {
        skipped.push({
          index: newRowIndexes[position],
          message: `${row.mobile} is already used by a contact.`,
        });
      }
    }

    return { created: inserted.size, skipped };
  }

  // Helpers

  // Runs the work in a transaction holding the contacts' locks (see
  // MobileNumberRepository.lockContacts()), given the ids of those found and
  // not soft-deleted. Read under the lock, so a contact deleted while the
  // work waited for it is not among them.
  private inContactLock<T>(
    contactIds: string[],
    work: (manager: EntityManager, activeIds: Set<string>) => Promise<T>,
  ) {
    return this.mobileNumberRepository.transaction(async (manager) => {
      const locked = await this.mobileNumberRepository.lockContacts(
        contactIds,
        manager,
      );
      const activeIds = new Set<string>();
      for (const { contactId, deletedAt } of locked) {
        if (deletedAt == null) {
          activeIds.add(contactId);
        }
      }

      return work(manager, activeIds);
    });
  }

  // Locks the mobile number's row and checks, now that its contact is
  // locked, that it still belongs to the contact it was read with.
  private async lockOwnedMobile(
    mobileNumberId: string,
    contactId: string,
    manager: EntityManager,
    withDeleted = false,
  ) {
    const mobileNumber = await this.mobileNumberRepository.findByIdForUpdate(
      mobileNumberId,
      manager,
      withDeleted,
    );

    if (mobileNumber === null) {
      throw new NotFoundException('Mobile-number not found');
    }

    if (mobileNumber.contactId !== contactId) {
      throw new ConflictException(
        'Mobile-number was moved to another contact meanwhile; try again',
      );
    }

    return mobileNumber;
  }

  async hasMobiles(contactId: string, manager?: EntityManager) {
    const contactsWithMobiles =
      await this.mobileNumberRepository.findContactIdsWithMobiles(
        [contactId],
        manager,
      );

    return contactsWithMobiles.has(contactId);
  }

  async checkExistingMobileNumber(mobileNumber: string, ignoreId?: string) {
    const existingMobileNumber = await this.mobileNumberRepository.exists(
      mobileNumber,
      ignoreId,
    );

    if (existingMobileNumber) {
      throw new ConflictException(`Mobile-number already exists`);
    }
  }

  // In a transaction, pass its manager so the check reads through it; the
  // unique index still catches a concurrent insert.
  async checkExistingMobileNumbers(
    mobileNumbers: string[],
    ignoreId?: string,
    manager?: EntityManager,
  ) {
    const existingMobileNumbers = await this.mobileNumberRepository.existsMany(
      mobileNumbers,
      ignoreId,
      manager,
    );

    if (existingMobileNumbers.length > 0) {
      const mobiles = existingMobileNumbers.map((mobile) => mobile.mobile);

      throw new ConflictException(
        `Existing mobile-numbers: ${mobiles.join(',')}`,
      );
    }
  }

  async checkContactExists(contactId: string) {
    const contactExists =
      await this.mobileNumberRepository.contactExists(contactId);

    if (!contactExists) {
      throw new NotFoundException('Contact not found');
    }
  }

  async findMobilesForContact(
    contactId: string,
    mobileIds: string[],
    manager?: EntityManager,
  ) {
    if (mobileIds.length === 0) {
      return [];
    }

    const mobiles = await this.mobileNumberRepository.findManyForContact(
      contactId,
      mobileIds,
      manager,
    );

    if (mobiles.length !== new Set(mobileIds).size) {
      throw new NotFoundException(
        'Some mobile-numbers were not found for this contact',
      );
    }

    return mobiles;
  }

  async checkExistingMobilesExcept(
    mobiles: string[],
    ignoreIds: string[],
    manager?: EntityManager,
  ) {
    const existingMobiles =
      await this.mobileNumberRepository.findActiveByMobiles(
        mobiles,
        ignoreIds,
        manager,
      );

    if (existingMobiles.length > 0) {
      throw new ConflictException(
        `Existing mobile-numbers: ${existingMobiles.map(({ mobile }) => mobile).join(', ')}`,
      );
    }
  }
}
