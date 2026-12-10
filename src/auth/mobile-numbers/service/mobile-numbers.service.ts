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

    if (mobileNumber == null) {
      throw new NotFoundException('Mobile-number not found');
    }

    return mobileNumber;
  }

  async create(dto: CreateMobileNumberDto) {
    await this.checkExistingMobileNumber(dto.mobile);

    const verifiedAt = dto.verified ? new Date() : null;

    const mobileNumber = await this.mobileNumberRepository.create({
      ...dto,
      verifiedAt,
    });
    await this.mobileNumberRepository.syncPrimary([mobileNumber.contactId]);

    return this.findById(mobileNumber.mobileId);
  }

  async createMany(dto: CreateManyMobileNumberDto, manager?: EntityManager) {
    await this.checkExistingMobileNumbers(dto.mobiles);

    const verifiedAt = dto.verified ? new Date() : null;
    const isFirstMobile = !(await this.hasMobiles(dto.contactId, manager));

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
    await this.mobileNumberRepository.syncPrimary([dto.contactId], manager);

    return mobiles;
  }

  async update(mobileNumberId: string, dto: UpdateMobileNumberDto) {
    const mobileNumber = await this.findById(mobileNumberId);
    let verifiedAt = mobileNumber.verifiedAt;

    if (dto.mobile !== undefined && dto.mobile !== mobileNumber.mobile) {
      await this.checkExistingMobileNumber(dto.mobile, mobileNumberId);
    }

    if (dto.verified !== undefined) {
      if (dto.verified === true && mobileNumber.verifiedAt == null) {
        verifiedAt = new Date();
      } else if (dto.verified == false) {
        verifiedAt = null;
      }
    }

    const contactIds = [mobileNumber.contactId];
    let isPrimary = mobileNumber.isPrimary;

    // Moved to another contact, it would clash with that contact's primary.
    if (
      dto.contactId !== undefined &&
      dto.contactId !== mobileNumber.contactId
    ) {
      contactIds.push(dto.contactId);
      isPrimary = false;
    }

    await this.mobileNumberRepository.update(mobileNumber, {
      ...dto,
      verifiedAt,
      isPrimary,
    });
    await this.mobileNumberRepository.syncPrimary(contactIds);

    return this.findById(mobileNumberId);
  }

  // Only a verified mobile number can be made primary, the same as when it's
  // picked automatically (see pickPrimaries()).
  async setPrimary(mobileNumberId: string) {
    const mobileNumber = await this.findById(mobileNumberId);

    if (mobileNumber.verifiedAt == null) {
      throw new BadRequestException(
        'Only a verified mobile number can be the primary mobile number',
      );
    }

    if (!mobileNumber.isPrimary) {
      await this.mobileNumberRepository.makePrimary(mobileNumber);
    }

    return this.findById(mobileNumberId);
  }

  async delete(mobileNumberId: string) {
    const mobileNumber = await this.findById(mobileNumberId);
    const deletedMobileNumber =
      await this.mobileNumberRepository.delete(mobileNumber);
    await this.mobileNumberRepository.syncPrimary([mobileNumber.contactId]);

    return deletedMobileNumber;
  }

  async deleteMany(mobileIds: string[], manager?: EntityManager) {
    const contactIds = await this.mobileNumberRepository.findContactIds(
      mobileIds,
      manager,
    );

    await this.mobileNumberRepository.deleteMany(mobileIds, manager);
    await this.mobileNumberRepository.syncPrimary(contactIds, manager);
  }

  // Replaces some of a contact's mobiles inside the caller's transaction: the
  // given rows are removed, the new numbers added unverified, and the primary
  // synced once. The caller has already checked the new numbers aren't used
  // by another contact; the unique index still rejects a race.
  async replaceForContact(
    contactId: string,
    removedIds: string[],
    mobiles: string[],
    manager: EntityManager,
  ) {
    if (removedIds.length > 0) {
      await this.mobileNumberRepository.deleteMany(removedIds, manager);
    }

    if (mobiles.length > 0) {
      await this.mobileNumberRepository.createMany(
        mobiles.map((mobile) => ({
          contactId,
          mobile,
          verifiedAt: null,
          isPrimary: false,
        })),
        manager,
      );
    }

    await this.mobileNumberRepository.syncPrimary([contactId], manager);
  }

  // Creates rows without a mobileId and updates rows with one, all in one
  // transaction. Changing a number clears its verification.
  async upsertMany({ contactId, mobiles }: UpsertManyMobileNumbersDto) {
    await this.checkContactExists(contactId);

    const mobileIds: string[] = [];
    const mobilesArray: string[] = [];

    for (const mobile of mobiles) {
      if (mobile.mobileId != null && mobile.mobileId !== '')
        mobileIds.push(mobile.mobileId);
      mobilesArray.push(mobile.mobile);
    }

    const existingMobiles = await this.findMobilesForContact(
      contactId,
      mobileIds,
    );

    await this.checkExistingMobilesExcept(mobilesArray, mobileIds);

    const existingMobilesById = new Map(
      existingMobiles.map((mobile) => [mobile.mobileId, mobile]),
    );

    // Same as createMany(): the first new mobile number of a contact without
    // any is its primary.
    let isFirstMobile = !(await this.hasMobiles(contactId));

    const entities = mobiles.map(
      ({ mobileId, mobile, mobileType, verified }) => {
        let existingMobile: MobileNumberEntity | undefined;
        if (mobileId != null && mobileId !== '')
          existingMobile = existingMobilesById.get(mobileId);
        const verifiedAt =
          verified === true ? (existingMobile?.verifiedAt ?? new Date()) : null;

        if (existingMobile == null) {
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

    await this.mobileNumberRepository.saveMany(entities);
    await this.mobileNumberRepository.syncPrimary([contactId]);

    return this.mobileNumberRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    mobileIds,
  }: DeleteManyMobileNumbersDto) {
    await this.findMobilesForContact(contactId, mobileIds);

    await this.mobileNumberRepository.deleteMany(mobileIds);
    await this.mobileNumberRepository.syncPrimary([contactId]);
  }

  async restore(mobileNumberId: string) {
    const mobileNumber = await this.mobileNumberRepository.findById(
      mobileNumberId,
      true,
    );

    if (mobileNumber == null) {
      throw new NotFoundException('Mobile-number not found');
    }

    await this.mobileNumberRepository.restore(mobileNumber);
    await this.mobileNumberRepository.syncPrimary([mobileNumber.contactId]);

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
    const contactIds: string[] = [];
    const insertRows: MobileNumberImportRow[] = [];

    const contactsWithMobiles =
      await this.mobileNumberRepository.findContactIdsWithMobiles(
        contactIds,
        manager,
      );
    const contactsWithPrimary = new Set<string>();

    for (const row of newRows) {
      contactIds.push(row.contactId);

      const isPrimary =
        !contactsWithMobiles.has(row.contactId) &&
        !contactsWithPrimary.has(row.contactId);
      if (isPrimary) contactsWithPrimary.add(row.contactId);

      insertRows.push({ ...row, isPrimary });
    }

    const inserted =
      await this.mobileNumberRepository.insertManyIgnoringDuplicates(
        insertRows,
        manager,
      );
    await this.mobileNumberRepository.syncPrimary(contactIds, manager);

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

  async checkExistingMobileNumbers(mobileNumbers: string[], ignoreId?: string) {
    const existingMobileNumbers = await this.mobileNumberRepository.existsMany(
      mobileNumbers,
      ignoreId,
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

  async findMobilesForContact(contactId: string, mobileIds: string[]) {
    if (mobileIds.length === 0) return [];

    const mobiles = await this.mobileNumberRepository.findManyForContact(
      contactId,
      mobileIds,
    );

    if (mobiles.length !== new Set(mobileIds).size) {
      throw new NotFoundException(
        'Some mobile-numbers were not found for this contact',
      );
    }

    return mobiles;
  }

  async checkExistingMobilesExcept(mobiles: string[], ignoreIds: string[]) {
    const existingMobiles =
      await this.mobileNumberRepository.findActiveByMobiles(mobiles, ignoreIds);

    if (existingMobiles.length > 0) {
      throw new ConflictException(
        `Existing mobile-numbers: ${existingMobiles.map(({ mobile }) => mobile).join(', ')}`,
      );
    }
  }
}
