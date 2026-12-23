import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository, SelectQueryBuilder } from 'typeorm';

import { FindJobApplicationQuestionAnswerDto } from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import {
  JobApplicationQuestionAnswerCreate,
  JobApplicationQuestionAnswerFindOne,
} from '@/job/job-application-question-answers/types';
import { EMPLOYER_JOB_SCOPE, EmployerJobOwner } from '@/job/jobs/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationQuestionAnswerRepository {
  constructor(
    @InjectRepository(JobApplicationQuestionAnswerEntity, 'postgres')
    private readonly repository: Repository<JobApplicationQuestionAnswerEntity>,
  ) {}

  async findAll(
    dto: FindJobApplicationQuestionAnswerDto,
    owner?: EmployerJobOwner,
  ) {
    const queryBuilder = this.createSelectQuery();

    this.scopeToEmployer(queryBuilder, owner);

    if (dto.jobApplicationId != null && dto.jobApplicationId !== '') {
      queryBuilder.andWhere(
        'jobApplicationQuestionAnswer.jobApplicationId = :jobApplicationId',
        { jobApplicationId: dto.jobApplicationId },
      );
    }

    if (
      dto.jobScreeningQuestionId != null &&
      dto.jobScreeningQuestionId !== ''
    ) {
      queryBuilder.andWhere(
        'jobApplicationQuestionAnswer.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      );
    }

    if (dto.isIdeal !== undefined) {
      queryBuilder.andWhere('jobApplicationQuestionAnswer.isIdeal = :isIdeal', {
        isIdeal: dto.isIdeal,
      });
    }

    if (dto.search != null && dto.search !== '') {
      queryBuilder.andWhere(
        'jobApplicationQuestionAnswer.answerLabel ILIKE :search',
        { search: `%${dto.search}%` },
      );
    }

    queryBuilder.orderBy('jobApplicationQuestionAnswer.createdAt', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobApplicationQuestionAnswerFindOne) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobApplicationQuestionAnswer')
      .andWhere(
        'jobApplicationQuestionAnswer.jobApplicationId = :jobApplicationId',
        { jobApplicationId: dto.jobApplicationId },
      )
      .andWhere(
        'jobApplicationQuestionAnswer.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId: dto.jobScreeningQuestionId },
      );

    if (dto.answerValue !== undefined) {
      queryBuilder.andWhere(
        'jobApplicationQuestionAnswer.answerValue = :answerValue',
        { answerValue: dto.answerValue },
      );
    }

    return queryBuilder.getOne();
  }

  // Answers already saved on the application for any of the given questions.
  async findByQuestionIds(
    jobApplicationId: string,
    jobScreeningQuestionIds: string[],
  ) {
    return this.repository.findBy({
      jobApplicationId,
      jobScreeningQuestionId: In(jobScreeningQuestionIds),
    });
  }

  async findById(
    jobApplicationQuestionAnswerId: string,
    owner?: EmployerJobOwner,
  ) {
    const queryBuilder = this.createSelectQuery().andWhere(
      'jobApplicationQuestionAnswer.jobApplicationQuestionAnswerId = :jobApplicationQuestionAnswerId',
      { jobApplicationQuestionAnswerId },
    );

    this.scopeToEmployer(queryBuilder, owner);

    return queryBuilder.getOne();
  }

  async create(data: JobApplicationQuestionAnswerCreate) {
    const newJobApplicationQuestionAnswer = this.repository.create(data);
    return this.repository.save(newJobApplicationQuestionAnswer);
  }

  // Saved in one transaction, so a failed row leaves none of them behind.
  // manager saves them in the caller's transaction instead.
  async createMany(
    data: JobApplicationQuestionAnswerCreate[],
    manager?: EntityManager,
  ) {
    const newJobApplicationQuestionAnswers = this.repository.create(data);
    const save = (transaction: EntityManager) =>
      transaction
        .getRepository(JobApplicationQuestionAnswerEntity)
        .save(newJobApplicationQuestionAnswers);

    return manager !== undefined
      ? save(manager)
      : this.repository.manager.transaction(save);
  }

  // ====== Helper functions ======

  // createdAt/updatedAt are select: false on BaseEntity but are part of the
  // response. findAll also orders by createdAt, which must be selected for
  // the DISTINCT subquery TypeORM builds when joins and pagination combine.
  private createSelectQuery() {
    return this.repository
      .createQueryBuilder('jobApplicationQuestionAnswer')
      .addSelect([
        'jobApplicationQuestionAnswer.createdAt',
        'jobApplicationQuestionAnswer.updatedAt',
      ]);
  }

  // undefined means no scoping (admin). Employers see answers on applications
  // to their jobs, except drafts, the same as the applicant views.
  private scopeToEmployer(
    queryBuilder: SelectQueryBuilder<JobApplicationQuestionAnswerEntity>,
    owner?: EmployerJobOwner,
  ) {
    if (owner === undefined) {
      return;
    }

    queryBuilder
      .innerJoin('jobApplicationQuestionAnswer.jobApplication', 'application')
      .innerJoin('application.job', 'job')
      .andWhere(EMPLOYER_JOB_SCOPE, owner)
      .andWhere('application.status <> :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });
  }
}
