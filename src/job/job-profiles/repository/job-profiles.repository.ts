import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobProfileDto } from '@/job/job-profiles/dto';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import {
  JobProfileCreate,
  JobProfileFindOne,
  JobProfileUpdate,
} from '@/job/job-profiles/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobProfileRepository {
  constructor(
    @InjectRepository(JobProfileEntity, 'postgres')
    private readonly repository: Repository<JobProfileEntity>,
  ) {}

  async findAll(dto: FindJobProfileDto) {
    const queryBuilder = this.repository.createQueryBuilder('jobProfile');

    if (dto.search) {
      queryBuilder.andWhere('jobProfile.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('jobProfile.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobProfile.deactivatedAt IS NULL');
    }

    // A stable order keeps pages from repeating or skipping profiles
    queryBuilder
      .orderBy('jobProfile.name', 'ASC')
      .addOrderBy('jobProfile.jobProfileId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          category: true,
        },
        select: {
          category: {
            jobCategoryId: true,
            name: true,
          },
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: JobProfileFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('jobProfile');

    if (dto.name) {
      queryBuilder.andWhere('jobProfile.name = :name', { name: dto.name });
    }

    if (ignoreId) {
      queryBuilder.andWhere('jobProfile.jobProfileId <> :jobProfileId', {
        jobProfileId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(jobProfileId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobProfileId,
      },
      relations: { category: true },
      withDeleted,
    });
  }

  async create(dto: JobProfileCreate) {
    const newJobProfile = this.repository.create(dto);
    return this.repository.save(newJobProfile);
  }

  async update(jobProfile: JobProfileEntity, dto: JobProfileUpdate) {
    this.repository.merge(jobProfile, dto);
    return this.repository.save(jobProfile);
  }

  async deactivate(jobProfile: JobProfileEntity) {
    jobProfile.deactivatedAt = new Date();
    return this.repository.save(jobProfile);
  }

  async activate(jobProfile: JobProfileEntity) {
    jobProfile.deactivatedAt = null;
    return this.repository.save(jobProfile);
  }

  async delete(jobProfile: JobProfileEntity) {
    jobProfile.deletedAt = new Date();
    return this.repository.save(jobProfile);
  }

  async restore(jobProfile: JobProfileEntity) {
    jobProfile.deletedAt = null;
    return this.repository.save(jobProfile);
  }
}
