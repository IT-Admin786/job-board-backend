import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { FindJobScreeningQuestionTypeDto } from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import {
  JobScreeningQuestionTypeCreate,
  JobScreeningQuestionTypeFindOne,
  JobScreeningQuestionTypeUpdate,
} from '@/job/job-screening-question-types/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTypeRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionTypeEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionTypeEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTypeDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionType',
    );

    if (dto.search) {
      queryBuilder.andWhere('jobScreeningQuestionType.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'jobScreeningQuestionType.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobScreeningQuestionType.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobScreeningQuestionTypeFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionType',
    );

    if (dto.name) {
      queryBuilder.andWhere('jobScreeningQuestionType.name = :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionType.jobScreeningQuestionTypeId <> :jobScreeningQuestionTypeId',
        { jobScreeningQuestionTypeId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionTypeId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        jobScreeningQuestionTypeId,
      },
      withDeleted,
    });
  }

  async findByIds(jobScreeningQuestionTypeIds: string[]) {
    return this.repository.findBy({
      jobScreeningQuestionTypeId: In(jobScreeningQuestionTypeIds),
    });
  }

  async create(dto: JobScreeningQuestionTypeCreate) {
    const newJobScreeningQuestionType = this.repository.create(dto);
    return this.repository.save(newJobScreeningQuestionType);
  }

  async update(
    jobScreeningQuestionType: JobScreeningQuestionTypeEntity,
    dto: JobScreeningQuestionTypeUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionType, dto);
    return this.repository.save(jobScreeningQuestionType);
  }

  async deactivate(jobScreeningQuestionType: JobScreeningQuestionTypeEntity) {
    jobScreeningQuestionType.deactivatedAt = new Date();
    return this.repository.save(jobScreeningQuestionType);
  }

  async activate(jobScreeningQuestionType: JobScreeningQuestionTypeEntity) {
    jobScreeningQuestionType.deactivatedAt = null;
    return this.repository.save(jobScreeningQuestionType);
  }

  async delete(jobScreeningQuestionTypeId: string) {
    return this.repository.softDelete({ jobScreeningQuestionTypeId });
  }

  async restore(jobScreeningQuestionTypeId: string) {
    return this.repository.restore({ jobScreeningQuestionTypeId });
  }
}
