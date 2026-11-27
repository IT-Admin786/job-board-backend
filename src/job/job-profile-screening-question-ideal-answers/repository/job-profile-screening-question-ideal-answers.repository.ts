import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobProfileScreeningQuestionIdealAnswerDto } from '@/job/job-profile-screening-question-ideal-answers/dto';
import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import {
  JobProfileScreeningQuestionIdealAnswerCreate,
  JobProfileScreeningQuestionIdealAnswerFindOne,
  JobProfileScreeningQuestionIdealAnswerUpdate,
} from '@/job/job-profile-screening-question-ideal-answers/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobProfileScreeningQuestionIdealAnswersRepository {
  constructor(
    @InjectRepository(JobProfileScreeningQuestionIdealAnswerEntity, 'postgres')
    private readonly repository: Repository<JobProfileScreeningQuestionIdealAnswerEntity>,
  ) {}

  async findAll(dto: FindJobProfileScreeningQuestionIdealAnswerDto) {
    const queryBuilder = this.repository.createQueryBuilder('idealAnswer');

    if (dto.jobProfileScreeningQuestionId) {
      queryBuilder.andWhere(
        'idealAnswer.jobProfileScreeningQuestionId = :jobProfileScreeningQuestionId',
        { jobProfileScreeningQuestionId: dto.jobProfileScreeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere('idealAnswer.idealAnswer ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobProfileScreeningQuestionIdealAnswerFindOne) {
    const queryBuilder = this.repository
      .createQueryBuilder('idealAnswer')
      .andWhere(
        'idealAnswer.jobProfileScreeningQuestionId = :jobProfileScreeningQuestionId',
        { jobProfileScreeningQuestionId: dto.jobProfileScreeningQuestionId },
      )
      .andWhere('idealAnswer.idealAnswer = :idealAnswer', {
        idealAnswer: dto.idealAnswer,
      });

    if (dto.ignoreId) {
      queryBuilder.andWhere(
        'idealAnswer.jobProfileScreeningQuestionIdealAnswerId <> :ignoreId',
        { ignoreId: dto.ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findOneById(jobProfileScreeningQuestionIdealAnswerId: string) {
    return this.repository.findOne({
      where: { jobProfileScreeningQuestionIdealAnswerId },
    });
  }

  async create(dto: JobProfileScreeningQuestionIdealAnswerCreate) {
    const newIdealAnswer = this.repository.create(dto);
    return this.repository.save(newIdealAnswer);
  }

  async update(
    idealAnswer: JobProfileScreeningQuestionIdealAnswerEntity,
    dto: JobProfileScreeningQuestionIdealAnswerUpdate,
  ) {
    this.repository.merge(idealAnswer, dto);
    return this.repository.save(idealAnswer);
  }

  async remove(jobProfileScreeningQuestionIdealAnswerId: string) {
    return this.repository.delete({ jobProfileScreeningQuestionIdealAnswerId });
  }
}
