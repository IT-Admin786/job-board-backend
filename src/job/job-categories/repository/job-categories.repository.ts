import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobCategoryDto } from '@/job/job-categories/dto';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import {
  JobCategoryCreate,
  JobCategoryFindOne,
  JobCategoryUpdate,
} from '@/job/job-categories/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobCategoryRepository {
  constructor(
    @InjectRepository(JobCategoryEntity, 'postgres')
    private readonly repository: Repository<JobCategoryEntity>,
  ) {}

  async findAll(dto: FindJobCategoryDto) {
    const queryBuilder = this.repository.createQueryBuilder('jobCategory');

    if (dto.search) {
      queryBuilder.andWhere('jobCategory.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('jobCategory.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobCategory.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobCategoryFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('jobCategory');

    if (dto.name) {
      queryBuilder.andWhere('jobCategory.name = :name', { name: dto.name });
    }

    if (ignoreId) {
      queryBuilder.andWhere('jobCategory.jobCategoryId <> :jobCategoryId', {
        jobCategoryId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(jobCategoryId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobCategoryId,
      },
      withDeleted,
    });
  }

  async create(dto: JobCategoryCreate) {
    const newJobCategory = this.repository.create(dto);
    return this.repository.save(newJobCategory);
  }

  async update(jobCategory: JobCategoryEntity, dto: JobCategoryUpdate) {
    this.repository.merge(jobCategory, dto);
    return this.repository.save(jobCategory);
  }

  async deactivate(jobCategory: JobCategoryEntity) {
    jobCategory.deactivatedAt = new Date();
    return this.repository.save(jobCategory);
  }

  async activate(jobCategory: JobCategoryEntity) {
    jobCategory.deactivatedAt = null;
    return this.repository.save(jobCategory);
  }

  async delete(jobCategoryId: string) {
    return this.repository.softDelete({ jobCategoryId });
  }

  async restore(jobCategoryId: string) {
    return this.repository.restore({ jobCategoryId });
  }
}
