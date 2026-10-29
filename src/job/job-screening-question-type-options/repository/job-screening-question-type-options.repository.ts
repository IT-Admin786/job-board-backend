import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningQuestionTypeOptionDto } from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import {
  JobScreeningQuestionTypeOptionCreate,
  JobScreeningQuestionTypeOptionFindOne,
  JobScreeningQuestionTypeOptionUpdate,
} from '@/job/job-screening-question-type-options/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTypeOptionRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionTypeOptionEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionTypeOptionEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTypeOptionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionTypeOption',
    );

    if (dto.jobScreeningQuestionTypeId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId = :jobScreeningQuestionTypeId',
        { jobScreeningQuestionTypeId: dto.jobScreeningQuestionTypeId },
      );
    }

    if (dto.jobScreeningQuestionOptionId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTypeOption.jobScreeningQuestionOptionId = :jobScreeningQuestionOptionId',
        { jobScreeningQuestionOptionId: dto.jobScreeningQuestionOptionId },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTypeOption.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTypeOption.deactivatedAt IS NULL',
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          jobScreeningQuestionOption: true,
          jobScreeningQuestionType: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: JobScreeningQuestionTypeOptionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionTypeOption')
      .andWhere(
        'jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId = :jobScreeningQuestionTypeId',
        { jobScreeningQuestionTypeId: dto.jobScreeningQuestionTypeId },
      )
      .andWhere(
        'jobScreeningQuestionTypeOption.jobScreeningQuestionOptionId = :jobScreeningQuestionOptionId',
        { jobScreeningQuestionOptionId: dto.jobScreeningQuestionOptionId },
      );

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTypeOption.jobScreeningQuestionTypeOptionId <> :jobScreeningQuestionTypeOptionId',
        { jobScreeningQuestionTypeOptionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionTypeOptionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        jobScreeningQuestionTypeOptionId,
      },
      withDeleted,
    });
  }

  async create(dto: JobScreeningQuestionTypeOptionCreate) {
    const newJobScreeningQuestionTypeOption = this.repository.create(dto);
    return this.repository.save(newJobScreeningQuestionTypeOption);
  }

  async update(
    jobScreeningQuestionTypeOption: JobScreeningQuestionTypeOptionEntity,
    dto: JobScreeningQuestionTypeOptionUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionTypeOption, dto);
    return this.repository.save(jobScreeningQuestionTypeOption);
  }

  async deactivate(
    jobScreeningQuestionTypeOption: JobScreeningQuestionTypeOptionEntity,
  ) {
    jobScreeningQuestionTypeOption.deactivatedAt = new Date();
    return this.repository.save(jobScreeningQuestionTypeOption);
  }

  async activate(
    jobScreeningQuestionTypeOption: JobScreeningQuestionTypeOptionEntity,
  ) {
    jobScreeningQuestionTypeOption.deactivatedAt = null;
    return this.repository.save(jobScreeningQuestionTypeOption);
  }

  async delete(jobScreeningQuestionTypeOptionId: string) {
    return this.repository.softDelete({ jobScreeningQuestionTypeOptionId });
  }

  async restore(jobScreeningQuestionTypeOptionId: string) {
    return this.repository.restore({ jobScreeningQuestionTypeOptionId });
  }
}
