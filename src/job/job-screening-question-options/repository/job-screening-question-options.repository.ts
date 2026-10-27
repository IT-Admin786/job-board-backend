import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningQuestionOptionDto } from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import {
  JobScreeningQuestionOptionCreate,
  JobScreeningQuestionOptionFindOne,
  JobScreeningQuestionOptionUpdate,
} from '@/job/job-screening-question-options/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionOptionRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionOptionEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionOptionEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionOptionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionOption',
    );

    if (dto.search) {
      queryBuilder.andWhere(
        '(jobScreeningQuestionOption.label ILIKE :search OR jobScreeningQuestionOption.value ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'jobScreeningQuestionOption.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobScreeningQuestionOption.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobScreeningQuestionOptionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionOption',
    );

    if (dto.value) {
      queryBuilder.andWhere('jobScreeningQuestionOption.value = :value', {
        value: dto.value,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionOption.jobScreeningQuestionOptionId <> :jobScreeningQuestionOptionId',
        { jobScreeningQuestionOptionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionOptionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        jobScreeningQuestionOptionId,
      },
      withDeleted,
    });
  }

  async create(dto: JobScreeningQuestionOptionCreate) {
    const newJobScreeningQuestionOption = this.repository.create(dto);
    return this.repository.save(newJobScreeningQuestionOption);
  }

  async update(
    jobScreeningQuestionOption: JobScreeningQuestionOptionEntity,
    dto: JobScreeningQuestionOptionUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionOption, dto);
    return this.repository.save(jobScreeningQuestionOption);
  }

  async deactivate(
    jobScreeningQuestionOption: JobScreeningQuestionOptionEntity,
  ) {
    jobScreeningQuestionOption.deactivatedAt = new Date();
    return this.repository.save(jobScreeningQuestionOption);
  }

  async activate(jobScreeningQuestionOption: JobScreeningQuestionOptionEntity) {
    jobScreeningQuestionOption.deactivatedAt = null;
    return this.repository.save(jobScreeningQuestionOption);
  }

  async delete(jobScreeningQuestionOptionId: string) {
    return this.repository.softDelete({ jobScreeningQuestionOptionId });
  }

  async restore(jobScreeningQuestionOptionId: string) {
    return this.repository.restore({ jobScreeningQuestionOptionId });
  }
}
