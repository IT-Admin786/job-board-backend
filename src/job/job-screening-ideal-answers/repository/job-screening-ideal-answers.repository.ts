import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import {
  CreateJobScreeningIdealAnswerDto,
  FindJobScreeningIdealAnswerDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';
import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
import { JobScreeningIdealAnswerFindOne } from '@/job/job-screening-ideal-answers/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningIdealAnswerRepository {
  constructor(
    @InjectRepository(JobScreeningIdealAnswerEntity, 'postgres')
    private readonly repository: Repository<JobScreeningIdealAnswerEntity>,
  ) {}

  async findAll(dto: FindJobScreeningIdealAnswerDto, schoolId?: string | null) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningIdealAnswer',
    );

    this.scopeToSchool(queryBuilder, schoolId);

    if (dto.jobScreeningQuestionId) {
      queryBuilder.andWhere(
        'jobScreeningIdealAnswer.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        'jobScreeningIdealAnswer.idealAnswer ILIKE :search',
        {
          search: `%${dto.search}%`,
        },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobScreeningIdealAnswerFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningIdealAnswer')
      .andWhere(
        'jobScreeningIdealAnswer.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      )
      .andWhere('jobScreeningIdealAnswer.idealAnswer = :idealAnswer', {
        idealAnswer: dto.idealAnswer,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningIdealAnswer.jobScreeningIdealAnswerId <> :jobScreeningIdealAnswerId',
        { jobScreeningIdealAnswerId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningIdealAnswerId: string,
    schoolId?: string | null,
    withDeleted: boolean = false,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningIdealAnswer')
      .andWhere(
        'jobScreeningIdealAnswer.jobScreeningIdealAnswerId = :jobScreeningIdealAnswerId',
        { jobScreeningIdealAnswerId },
      );

    this.scopeToSchool(queryBuilder, schoolId);

    if (withDeleted) {
      queryBuilder.withDeleted();
    }

    return queryBuilder.getOne();
  }

  async create(dto: CreateJobScreeningIdealAnswerDto) {
    const newJobScreeningIdealAnswer = this.repository.create(dto);
    return this.repository.save(newJobScreeningIdealAnswer);
  }

  async update(
    jobScreeningIdealAnswer: JobScreeningIdealAnswerEntity,
    dto: UpdateJobScreeningIdealAnswerDto,
  ) {
    this.repository.merge(jobScreeningIdealAnswer, dto);
    return this.repository.save(jobScreeningIdealAnswer);
  }

  async delete(jobScreeningIdealAnswerId: string) {
    return this.repository.softDelete({ jobScreeningIdealAnswerId });
  }

  async restore(jobScreeningIdealAnswerId: string) {
    return this.repository.restore({ jobScreeningIdealAnswerId });
  }

  // ====== Helper functions ======

  // undefined means no scoping (admin). null is an employer without a school,
  // which matches no jobs.
  private scopeToSchool(
    queryBuilder: SelectQueryBuilder<JobScreeningIdealAnswerEntity>,
    schoolId?: string | null,
  ) {
    if (schoolId === undefined) {
      return;
    }

    queryBuilder
      .innerJoin('jobScreeningIdealAnswer.jobScreeningQuestion', 'question')
      .innerJoin('question.job', 'job')
      .andWhere('job.schoolId = :schoolId', { schoolId });
  }
}
