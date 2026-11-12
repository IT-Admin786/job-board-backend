import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningTemplateIdealAnswerDto } from '@/job/job-screening-template-ideal-answers/dto';
import { JobScreeningTemplateIdealAnswerEntity } from '@/job/job-screening-template-ideal-answers/entity';
import {
  JobScreeningTemplateIdealAnswerCreate,
  JobScreeningTemplateIdealAnswerFindOne,
  JobScreeningTemplateIdealAnswerUpdate,
} from '@/job/job-screening-template-ideal-answers/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningTemplateIdealAnswerRepository {
  constructor(
    @InjectRepository(JobScreeningTemplateIdealAnswerEntity, 'postgres')
    private readonly repository: Repository<JobScreeningTemplateIdealAnswerEntity>,
  ) {}

  async findAll(dto: FindJobScreeningTemplateIdealAnswerDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningTemplateIdealAnswer',
    );

    if (dto.jobScreeningQuestionTemplateId) {
      queryBuilder.andWhere(
        'jobScreeningTemplateIdealAnswer.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        'jobScreeningTemplateIdealAnswer.idealAnswer ILIKE :search',
        { search: `%${dto.search}%` },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(
    dto: JobScreeningTemplateIdealAnswerFindOne,
    ignoreId?: string,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningTemplateIdealAnswer')
      .andWhere(
        'jobScreeningTemplateIdealAnswer.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      )
      .andWhere('jobScreeningTemplateIdealAnswer.idealAnswer = :idealAnswer', {
        idealAnswer: dto.idealAnswer,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningTemplateIdealAnswer.jobScreeningTemplateIdealAnswerId <> :jobScreeningTemplateIdealAnswerId',
        { jobScreeningTemplateIdealAnswerId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningTemplateIdealAnswerId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningTemplateIdealAnswerId },
      withDeleted,
    });
  }

  async create(data: JobScreeningTemplateIdealAnswerCreate) {
    const newJobScreeningTemplateIdealAnswer = this.repository.create(data);
    return this.repository.save(newJobScreeningTemplateIdealAnswer);
  }

  async update(
    jobScreeningTemplateIdealAnswer: JobScreeningTemplateIdealAnswerEntity,
    dto: JobScreeningTemplateIdealAnswerUpdate,
  ) {
    this.repository.merge(jobScreeningTemplateIdealAnswer, dto);
    return this.repository.save(jobScreeningTemplateIdealAnswer);
  }

  async delete(jobScreeningTemplateIdealAnswerId: string) {
    return this.repository.softDelete({ jobScreeningTemplateIdealAnswerId });
  }

  async restore(jobScreeningTemplateIdealAnswerId: string) {
    return this.repository.restore({ jobScreeningTemplateIdealAnswerId });
  }
}
