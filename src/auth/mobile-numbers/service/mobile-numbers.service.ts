import {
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
import { MobileNumberImport } from '@/auth/mobile-numbers/types';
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

    if (!mobileNumber) {
      throw new NotFoundException('Mobile-number not found');
    }

    return mobileNumber;
  }

  async create(dto: CreateMobileNumberDto) {
    await this.checkExistingMobileNumber(dto.mobile);

    const verifiedAt = dto.verified ? new Date() : null;

    return this.mobileNumberRepository.create({
      ...dto,
      verifiedAt,
    });
  }

  async createMany(dto: CreateManyMobileNumberDto, manager?: EntityManager) {
    await this.checkExistingMobileNumbers(dto.mobiles);

    const verifiedAt = dto.verified ? new Date() : null;

    const phonesDto = dto.mobiles.map((mobile) => ({
      contactId: dto.contactId,
      verifiedAt,
      mobile,
    }));

    return this.mobileNumberRepository.createMany(phonesDto, manager);
  }

  async update(mobileNumberId: string, dto: UpdateMobileNumberDto) {
    const mobileNumber = await this.findById(mobileNumberId);
    let verifiedAt = mobileNumber.verifiedAt;

    if (dto.mobile !== undefined && dto.mobile !== mobileNumber.mobile) {
      await this.checkExistingMobileNumber(dto.mobile, mobileNumberId);
    }

    if (dto.verified !== undefined) {
      if (dto.verified && !mobileNumber.verifiedAt) {
        verifiedAt = new Date();
      } else if (dto.verified == false) {
        verifiedAt = null;
      }
    }

    return await this.mobileNumberRepository.update(mobileNumber, {
      ...dto,
      verifiedAt,
    });
  }

  async delete(mobileNumberId: string) {
    const mobileNumber = await this.findById(mobileNumberId);
    return await this.mobileNumberRepository.delete(mobileNumber);
  }

  async deleteMany(mobileIds: string[], manager?: EntityManager) {
    return this.mobileNumberRepository.deleteMany(mobileIds, manager);
  }

  // Creates rows without a mobileId and updates rows with one, all in one
  // transaction. Changing a number clears its verification.
  async upsertMany({ contactId, mobiles }: UpsertManyMobileNumbersDto) {
    await this.checkContactExists(contactId);

    const mobileIds: string[] = [];
    const mobilesArray: string[] = [];

    for (const mobile of mobiles) {
      if (mobile.mobileId) mobileIds.push(mobile.mobileId);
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

    const entities = mobiles.map(
      ({ mobileId, mobile, mobileType, verified }) => {
        let existingMobile: MobileNumberEntity | undefined;
        if (mobileId) existingMobile = existingMobilesById.get(mobileId);
        const verifiedAt = verified
          ? existingMobile?.verifiedAt || new Date()
          : null;

        if (!existingMobile) {
          return this.mobileNumberRepository.build({
            contactId,
            mobile,
            mobileType,
            verifiedAt,
          });
        }

        existingMobile.mobile = mobile;
        existingMobile.mobileType = mobileType ?? existingMobile.mobileType;
        existingMobile.verifiedAt = verifiedAt;

        return existingMobile;
      },
    );

    await this.mobileNumberRepository.saveMany(entities);

    return this.mobileNumberRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    mobileIds,
  }: DeleteManyMobileNumbersDto) {
    await this.findMobilesForContact(contactId, mobileIds);

    return this.mobileNumberRepository.deleteMany(mobileIds);
  }

  async restore(mobileNumberId: string) {
    const mobileNumber = await this.mobileNumberRepository.findById(
      mobileNumberId,
      true,
    );

    if (!mobileNumber) {
      throw new NotFoundException('Mobile-number not found');
    }

    return await this.mobileNumberRepository.restore(mobileNumber);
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

    const inserted =
      await this.mobileNumberRepository.insertManyIgnoringDuplicates(
        newRows,
        manager,
      );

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

    if (existingMobileNumbers.length) {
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

    if (existingMobiles.length) {
      throw new ConflictException(
        `Existing mobile-numbers: ${existingMobiles.map(({ mobile }) => mobile).join(', ')}`,
      );
    }
  }
}
