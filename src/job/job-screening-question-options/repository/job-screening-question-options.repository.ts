import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import {
  CreateJobScreeningQuestionOptionDto,
  FindJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import {
  JobScreeningQuestionOptionFindOne,
  JobScreeningQuestionOptionUpdate,
} from '@/job/job-screening-question-options/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionOptionRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionOptionEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionOptionEntity>,
  ) {}

  async findAll(
    dto: FindJobScreeningQuestionOptionDto,
    schoolId?: string | null,
  ) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionOption',
    );

    this.scopeToSchool(queryBuilder, schoolId);

    if (dto.jobScreeningQuestionId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionOption.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        '(jobScreeningQuestionOption.label ILIKE :search OR jobScreeningQuestionOption.value ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobScreeningQuestionOptionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionOption')
      .andWhere(
        'jobScreeningQuestionOption.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      )
      .andWhere('jobScreeningQuestionOption.value = :value', {
        value: dto.value,
      });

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
    schoolId?: string | null,
    withDeleted: boolean = false,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionOption')
      .andWhere(
        'jobScreeningQuestionOption.jobScreeningQuestionOptionId = :jobScreeningQuestionOptionId',
        { jobScreeningQuestionOptionId },
      );

    this.scopeToSchool(queryBuilder, schoolId);

    if (withDeleted) {
      queryBuilder.withDeleted();
    }

    return queryBuilder.getOne();
  }

  async create(dto: CreateJobScreeningQuestionOptionDto) {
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

  async delete(jobScreeningQuestionOptionId: string) {
    return this.repository.softDelete({ jobScreeningQuestionOptionId });
  }

  async restore(jobScreeningQuestionOptionId: string) {
    return this.repository.restore({ jobScreeningQuestionOptionId });
  }

  // ====== Helper functions ======

  // undefined means no scoping (admin). null is an employer without a school,
  // which matches no jobs.
  private scopeToSchool(
    queryBuilder: SelectQueryBuilder<JobScreeningQuestionOptionEntity>,
    schoolId?: string | null,
  ) {
    if (schoolId === undefined) {
      return;
    }

    queryBuilder
      .innerJoin('jobScreeningQuestionOption.jobScreeningQuestion', 'question')
      .innerJoin('question.job', 'job')
      .andWhere('job.schoolId = :schoolId', { schoolId });
  }
}
