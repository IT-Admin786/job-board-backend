import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateDistrictDto,
  FindDistrictDto,
  UpdateDistrictDto,
} from '@/school/districts/dto';
import { DistrictRepository } from '@/school/districts/repository';
import { DistrictFindOne } from '@/school/districts/types';

@Injectable()
export class DistrictsService {
  constructor(private readonly districtRepository: DistrictRepository) {}

  async findAll(dto: FindDistrictDto) {
    const [districts, total] = await this.districtRepository.findAll(dto);

    return { data: districts, total };
  }

  async findById(districtId: string) {
    const district = await this.districtRepository.findById(districtId);

    if (!district) {
      throw new NotFoundException('District not found');
    }

    return district;
  }

  async create(dto: CreateDistrictDto) {
    await this.checkExistingDistrict({
      name: dto.name,
    });

    return await this.districtRepository.create(dto);
  }

  async update(districtId: string, dto: UpdateDistrictDto) {
    const district = await this.findById(districtId);

    if (dto.name) {
      await this.checkExistingDistrict(
        {
          name: dto.name,
        },
        districtId,
      );
    }

    return this.districtRepository.update(district, dto);
  }

  async delete(districtId: string) {
    return this.districtRepository.delete(districtId);
  }

  async restore(districtId: string) {
    const district = await this.districtRepository.findById(districtId, true);

    if (!district) {
      throw new NotFoundException('District not found');
    }

    return this.districtRepository.restore(districtId);
  }

  // ====== Helper functions ======

  async checkExistingDistrict(dto: DistrictFindOne, ignoreId?: string) {
    const existingDistrict = await this.districtRepository.findOne(
      dto,
      ignoreId,
    );

    if (existingDistrict !== null) {
      throw new ConflictException(`District with same name already exists`);
    }
  }
}
