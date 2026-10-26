import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import {
  CreateSchoolTypeDto,
  FindSchoolTypeDto,
  UpdateSchoolTypeDto,
} from '@/common/school-types/dto';
import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypeFindOne } from '@/common/school-types/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class SchoolTypeRepository {
  constructor(
    @InjectRepository(SchoolTypeEntity, 'postgres')
    private readonly repository: Repository<SchoolTypeEntity>,
  ) {}

  async findAll(dto: FindSchoolTypeDto) {
    const queryBuilder = this.repository.createQueryBuilder('schoolType');

    if (dto.search) {
      queryBuilder.andWhere('schoolType.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: SchoolTypeFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder = this.repository.createQueryBuilder('schoolType');

    if (dto.name) {
      queryBuilder.orWhere('schoolType.name ILIKE :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere('schoolType.schoolTypeId <> :schoolTypeId', {
        schoolTypeId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(schoolTypeId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        schoolTypeId,
      },
      withDeleted,
    });
  }

  async findManyByIds(schoolTypeIds: string[], withDeleted: boolean = false) {
    return this.repository.find({
      where: {
        schoolTypeId: In(schoolTypeIds),
      },
      withDeleted,
    });
  }

  async create(dto: CreateSchoolTypeDto) {
    const newSchoolType = this.repository.create(dto);
    return this.repository.save(newSchoolType);
  }

  async update(schoolType: SchoolTypeEntity, dto: UpdateSchoolTypeDto) {
    this.repository.merge(schoolType, dto);
    return this.repository.save(schoolType);
  }

  async delete(schoolType: SchoolTypeEntity) {
    schoolType.deletedAt = new Date();
    return this.repository.save(schoolType);
  }

  async restore(schoolType: SchoolTypeEntity) {
    schoolType.deletedAt = null;
    return this.repository.save(schoolType);
  }
}
