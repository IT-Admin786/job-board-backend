import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobProfileScreeningQuestionDto } from '@/job/job-profile-screening-questions/dto';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import {
  JobProfileScreeningQuestionCreate,
  JobProfileScreeningQuestionFindOne,
  JobProfileScreeningQuestionUpdate,
} from '@/job/job-profile-screening-questions/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobProfileScreeningQuestionsRepository {
  constructor(
    @InjectRepository(JobProfileScreeningQuestionEntity, 'postgres')
    private readonly repository: Repository<JobProfileScreeningQuestionEntity>,
  ) {}

  async findAll(dto: FindJobProfileScreeningQuestionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobProfileScreeningQuestion',
    );

    if (dto.jobProfileId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.jobProfileId = :jobProfileId',
        { jobProfileId: dto.jobProfileId },
      );
    }

    if (dto.screeningQuestionId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.deactivatedAt IS NULL',
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          profile: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: JobProfileScreeningQuestionFindOne) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobProfileScreeningQuestion',
    );

    queryBuilder
      .andWhere('jobProfileScreeningQuestion.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      })
      .andWhere(
        'jobProfileScreeningQuestion.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );

    if (dto.ignoreId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.jobProfileScreeningQuestionId <> :jobProfileScreeningQuestionId',
        { jobProfileScreeningQuestionId: dto.ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findOneById(
    jobProfileScreeningQuestionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        jobProfileScreeningQuestionId,
      },
      relations: {
        profile: true,
      },
      withDeleted,
    });
  }

  async create(dto: JobProfileScreeningQuestionCreate) {
    const newJobProfileScreeningQuestion = this.repository.create(dto);
    return this.repository.save(newJobProfileScreeningQuestion);
  }

  async update(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
    dto: JobProfileScreeningQuestionUpdate,
  ) {
    this.repository.merge(jobProfileScreeningQuestion, dto);
    return this.repository.save(jobProfileScreeningQuestion);
  }

  async deactivate(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
  ) {
    jobProfileScreeningQuestion.deactivatedAt =
      jobProfileScreeningQuestion.deactivatedAt ?? new Date();
    return this.repository.save(jobProfileScreeningQuestion);
  }

  async activate(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
  ) {
    jobProfileScreeningQuestion.deactivatedAt = null;
    return this.repository.save(jobProfileScreeningQuestion);
  }

  async remove(jobProfileScreeningQuestionId: string) {
    return this.repository.softDelete({ jobProfileScreeningQuestionId });
  }

  async restore(jobProfileScreeningQuestionId: string) {
    return this.repository.restore({ jobProfileScreeningQuestionId });
  }
}
