import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import {
  CreateSchoolDto,
  FindSchoolDto,
  UpdateSchoolDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolFindOne } from '@/school/schools/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class SchoolRepository {
  constructor(
    @InjectRepository(SchoolEntity, 'postgres')
    private readonly repository: Repository<SchoolEntity>,
  ) {}

  async count(dto: FindSchoolDto) {
    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.search) {
      queryBuilder.andWhere('school.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    return queryBuilder.getCount();
  }

  async findAll(dto: FindSchoolDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district');

    if (dto.search) {
      queryBuilder.andWhere('school.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          address: true,
        },
      })
      .getManyAndCount();
  }

  async exists(dto: SchoolFindOne, ignoreId?: string) {
    if (!dto.name && !dto.slug) return null;

    const queryBuilder = this.repository.createQueryBuilder('school');

    if (dto.name) {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug) {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId) {
      queryBuilder.andWhere('school.schoolId <> :schoolId', {
        schoolId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findOne(dto: SchoolFindOne, ignoreId?: string) {
    if (!dto.name && !dto.slug) return null;

    const queryBuilder = this.repository
      .createQueryBuilder('school')
      .leftJoinAndSelect('school.address', 'address')
      .leftJoinAndSelect('school.district', 'district');

    if (dto.name) {
      queryBuilder.andWhere('school.name = :name', { name: dto.name });
    }

    if (dto.slug) {
      queryBuilder.andWhere('school.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId) {
      queryBuilder.andWhere('school.schoolId <> :schoolId', {
        schoolId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(schoolId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        schoolId,
      },
      relations: {
        address: true,
        district: true,
      },
      withDeleted,
    });
  }

  async findByIds(schoolIds: string[]) {
    return this.repository.find({
      where: { schoolId: In(schoolIds) },
    });
  }

  async create(dto: CreateSchoolDto) {
    const newSchool = this.repository.create(dto);
    return this.repository.save(newSchool);
  }

  async update(school: SchoolEntity, dto: UpdateSchoolDto) {
    this.repository.merge(school, dto);
    return this.repository.save(school);
  }

  async delete(schoolId: string) {
    return this.repository.softDelete({ schoolId });
  }

  async restore(schoolId: string) {
    return this.repository.restore({ schoolId });
  }
}
