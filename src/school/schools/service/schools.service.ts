import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateSchoolDto,
  FindSchoolDto,
  UpdateSchoolDto,
} from '@/school/schools/dto';
import { SchoolRepository } from '@/school/schools/repository';
import { SchoolFindOne } from '@/school/schools/types';

@Injectable()
export class SchoolsService {
  constructor(private readonly schoolRepository: SchoolRepository) {}

  async count(dto: FindSchoolDto) {
    return await this.schoolRepository.count(dto);
  }

  async findAll(dto: FindSchoolDto) {
    const [schools, total] = await this.schoolRepository.findAll(dto);

    return { data: schools, total };
  }

  async findById(schoolId: string) {
    const school = await this.schoolRepository.findById(schoolId);

    if (!school) {
      throw new NotFoundException('School not found');
    }

    return school;
  }

  async findByIds(schoolIds: string[]) {
    if (schoolIds.length === 0) return [];

    const schools = await this.schoolRepository.findByIds(schoolIds);

    if (schools.length !== schoolIds.length) {
      throw new NotFoundException('Some schools were not found');
    }

    return schools;
  }

  async create(dto: CreateSchoolDto) {
    await this.checkExistingSchool({ name: dto.name });

    return await this.schoolRepository.create(dto);
  }

  async update(schoolId: string, dto: UpdateSchoolDto) {
    const school = await this.findById(schoolId);

    if (dto.name || dto.slug) {
      await this.checkExistingSchool(
        { name: dto.name, slug: dto.slug },
        schoolId,
      );
    }

    return this.schoolRepository.update(school, dto);
  }

  async delete(schoolId: string) {
    return this.schoolRepository.delete(schoolId);
  }

  async restore(schoolId: string) {
    const school = await this.schoolRepository.findById(schoolId, true);

    if (!school) {
      throw new NotFoundException('School not found');
    }

    return this.schoolRepository.restore(schoolId);
  }

  // ====== Helper functions ======

  async checkExistingSchool(dto: SchoolFindOne, ignoreId?: string) {
    const existingDistrict = await this.schoolRepository.exists(dto, ignoreId);

    if (existingDistrict) {
      throw new ConflictException(
        `School with same name, or slug already exists`,
      );
    }
  }
}
