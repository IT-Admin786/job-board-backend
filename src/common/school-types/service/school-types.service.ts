import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateSchoolTypeDto,
  FindSchoolTypeDto,
  UpdateSchoolTypeDto,
} from '@/common/school-types/dto';
import { SchoolTypeRepository } from '@/common/school-types/repository';
import { SchoolTypeFindOne } from '@/common/school-types/types';

@Injectable()
export class SchoolTypesService {
  constructor(private readonly schoolTypeRepository: SchoolTypeRepository) {}

  async findAll(dto: FindSchoolTypeDto) {
    const [schoolTypes, total] = await this.schoolTypeRepository.findAll(dto);

    return { data: schoolTypes, total };
  }

  async findById(schoolTypeId: string) {
    const schoolType = await this.schoolTypeRepository.findById(schoolTypeId);

    if (!schoolType) {
      throw new NotFoundException('School type not found');
    }

    return schoolType;
  }

  async findManyByIds(schoolTypeIds: string[]) {
    const schoolTypes =
      await this.schoolTypeRepository.findManyByIds(schoolTypeIds);

    if (schoolTypes.length !== schoolTypeIds.length) {
      throw new NotFoundException('All school types not found');
    }

    return schoolTypes;
  }

  async create(dto: CreateSchoolTypeDto) {
    await this.checkExistingSchoolType({ name: dto.name });

    return await this.schoolTypeRepository.create(dto);
  }

  async update(schoolTypeId: string, dto: UpdateSchoolTypeDto) {
    const schoolType = await this.findById(schoolTypeId);

    await this.checkExistingSchoolType(
      {
        name: dto.name,
      },
      schoolType.schoolTypeId,
    );

    return this.schoolTypeRepository.update(schoolType, dto);
  }

  async delete(schoolTypeId: string) {
    const schoolType = await this.findById(schoolTypeId);
    return this.schoolTypeRepository.delete(schoolType);
  }

  async restore(schoolTypeId: string) {
    const schoolType = await this.schoolTypeRepository.findById(
      schoolTypeId,
      true,
    );

    if (!schoolType) {
      throw new NotFoundException('School type not found');
    }

    return this.schoolTypeRepository.restore(schoolType);
  }

  // ====== Helper functions ======

  async checkExistingSchoolType(params: SchoolTypeFindOne, ignoreId?: string) {
    const existingSchoolType = await this.schoolTypeRepository.findOne(
      params,
      ignoreId,
    );

    if (existingSchoolType !== null) {
      throw new ConflictException(`School type with same name already exists`);
    }
  }
}
