import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateManyMobileNumberDto,
  CreateMobileNumberDto,
  FindMobileNumberDto,
  UpdateMobileNumberDto,
} from '@/auth/mobile-numbers/dto';
import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';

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
}
