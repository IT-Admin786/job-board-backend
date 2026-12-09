import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, SelectQueryBuilder } from 'typeorm';

import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import { FindJobScreeningQuestionDto } from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import {
  JobScreeningQuestionCreate,
  JobScreeningQuestionFindOne,
  JobScreeningQuestionUpdate,
} from '@/job/job-screening-questions/types';
import { EMPLOYER_JOB_SCOPE, EmployerJobOwner } from '@/job/jobs/types';
import { JobStatusEnum } from '@/job/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionDto, owner?: EmployerJobOwner) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestion',
    );

    this.scopeToEmployer(queryBuilder, owner);

    if (dto.jobId) {
      queryBuilder.andWhere('jobScreeningQuestion.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (dto.screeningQuestionId) {
      queryBuilder.andWhere(
        'jobScreeningQuestion.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere('jobScreeningQuestion.question ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobScreeningQuestionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .andWhere('jobScreeningQuestion.jobId = :jobId', { jobId: dto.jobId })
      .andWhere('jobScreeningQuestion.question = :question', {
        question: dto.question,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestion.jobScreeningQuestionId <> :jobScreeningQuestionId',
        { jobScreeningQuestionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  // Questions of a job worded the same as any of the given ones.
  async findByQuestions(jobId: string, questions: string[]) {
    return this.repository.findBy({ jobId, question: In(questions) });
  }

  async findByIdsForEmployer(
    jobScreeningQuestionIds: string[],
    owner?: EmployerJobOwner,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .andWhere(
        'jobScreeningQuestion.jobScreeningQuestionId IN (:...jobScreeningQuestionIds)',
        { jobScreeningQuestionIds },
      );

    this.scopeToEmployer(queryBuilder, owner);

    return queryBuilder.getMany();
  }

  async findByJobId(jobId: string) {
    return this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .leftJoinAndSelect('jobScreeningQuestion.options', 'option')
      .leftJoinAndSelect('jobScreeningQuestion.idealAnswers', 'idealAnswer')
      .where('jobScreeningQuestion.jobId = :jobId', { jobId })
      .orderBy('jobScreeningQuestion.createdAt', 'ASC')
      .getMany();
  }

  // Used by the find-one endpoints only. update saves the entity it loads,
  // and a loaded type relation would override a changed type id.
  async findOneById(jobScreeningQuestionId: string, owner?: EmployerJobOwner) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .andWhere(
        'jobScreeningQuestion.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId },
      );

    this.scopeToEmployer(queryBuilder, owner);

    return queryBuilder
      .setFindOptions({
        relations: {
          screeningQuestion: {
            options: true,
          },
          options: true,
          idealAnswers: true,
        },
      })
      .getOne();
  }

  async findById(
    jobScreeningQuestionId: string,
    owner?: EmployerJobOwner,
    withDeleted: boolean = false,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .andWhere(
        'jobScreeningQuestion.jobScreeningQuestionId = :jobScreeningQuestionId',
        { jobScreeningQuestionId },
      );

    this.scopeToEmployer(queryBuilder, owner);

    if (withDeleted) {
      queryBuilder.withDeleted();
    }

    return queryBuilder.getOne();
  }

  // Questions by id with their options, ideal answers and the answers of
  // the given application, in the order they were added.
  // Includes deleted questions, so answers given before a question was
  // deleted or replaced still show and are scored. withDeleted() also
  // lifts the filter on the joins, so their deleted rows are left out by hand.
  async findByIds(jobScreeningQuestionIds: string[], jobApplicationId: string) {
    return this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .withDeleted()
      .leftJoinAndSelect(
        'jobScreeningQuestion.options',
        'option',
        'option.deletedAt IS NULL',
      )
      .leftJoinAndSelect(
        'jobScreeningQuestion.idealAnswers',
        'idealAnswer',
        'idealAnswer.deletedAt IS NULL',
      )
      .leftJoinAndSelect(
        'jobScreeningQuestion.applicationAnswers',
        'applicantAnswer',
        'applicantAnswer.jobApplicationId = :jobApplicationId AND applicantAnswer.deletedAt IS NULL',
        { jobApplicationId },
      )
      .where(
        'jobScreeningQuestion.jobScreeningQuestionId IN (:...jobScreeningQuestionIds)',
        {
          jobScreeningQuestionIds,
        },
      )
      .orderBy('jobScreeningQuestion.createdAt', 'ASC')
      .getMany();
  }

  // The questions an application answered with its answers, for the
  // candidate. Whether an answer is ideal, the ideal answers and the numeric
  // range are not selected so they never reach the candidate.
  async findAnsweredForCandidate(jobApplicationId: string) {
    return this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .select([
        'jobScreeningQuestion.jobScreeningQuestionId',
        'jobScreeningQuestion.question',
        'jobScreeningQuestion.questionInputType',
      ])
      .innerJoin(
        'jobScreeningQuestion.applicationAnswers',
        'applicationAnswer',
        'applicationAnswer.jobApplicationId = :jobApplicationId',
        { jobApplicationId },
      )
      .addSelect([
        'applicationAnswer.jobApplicationQuestionAnswerId',
        'applicationAnswer.answerLabel',
        'applicationAnswer.answerValue',
      ])
      .orderBy('jobScreeningQuestion.createdAt', 'ASC')
      .addOrderBy('applicationAnswer.createdAt', 'ASC')
      .getMany();
  }

  // Questions an applicant answers, only on open jobs. Ideal answers and the
  // numeric range are not selected so they never reach the applicant.
  async findForApplicant(jobId: string) {
    return this.repository
      .createQueryBuilder('jobScreeningQuestion')
      .select([
        'jobScreeningQuestion.jobScreeningQuestionId',
        'jobScreeningQuestion.jobId',
        'jobScreeningQuestion.screeningQuestionId',
        'jobScreeningQuestion.question',
        'jobScreeningQuestion.questionInputType',
        'jobScreeningQuestion.dealBreaker',
        'jobScreeningQuestion.isRequired',
      ])
      .innerJoin('jobScreeningQuestion.job', 'job')
      .leftJoinAndSelect('jobScreeningQuestion.options', 'option')
      .where('jobScreeningQuestion.jobId = :jobId', { jobId })
      .andWhere('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN })
      .orderBy('jobScreeningQuestion.createdAt', 'ASC')
      .addOrderBy('option.createdAt', 'ASC')
      .getMany();
  }

  // Current options and ideal answers of a question. Kept apart from
  // findById so update can check the ids it is sent against them.
  async findAnswers(jobScreeningQuestionId: string) {
    const [options, idealAnswers] = await Promise.all([
      this.repository.manager
        .getRepository(JobScreeningQuestionOptionEntity)
        .findBy({ jobScreeningQuestionId }),
      this.repository.manager
        .getRepository(JobScreeningIdealAnswerEntity)
        .findBy({ jobScreeningQuestionId }),
    ]);

    return { options, idealAnswers };
  }

  // Options and ideal answers are inserted through the relation cascade.
  async create(data: JobScreeningQuestionCreate) {
    const newJobScreeningQuestion = this.repository.create(data);
    return this.repository.save(newJobScreeningQuestion);
  }

  // The questions, with their options and ideal answers, are saved in one
  // transaction, so a failed row leaves none of them behind.
  async createMany(data: JobScreeningQuestionCreate[]) {
    const newJobScreeningQuestions = this.repository.create(data);

    return this.repository.manager.transaction((manager) =>
      manager
        .getRepository(JobScreeningQuestionEntity)
        .save(newJobScreeningQuestions),
    );
  }

  // Saving the question and dropping its stale options and ideal answers
  // share one transaction. When data has options or idealAnswers, the cascade
  // saves that list and deletes the rows left out of it.
  async update(
    jobScreeningQuestion: JobScreeningQuestionEntity,
    dto: JobScreeningQuestionUpdate,
    { deleteOptions = false, deleteIdealAnswers = false } = {},
  ) {
    this.repository.merge(jobScreeningQuestion, dto);

    return this.repository.manager.transaction(async (manager) => {
      const { jobScreeningQuestionId } = jobScreeningQuestion;

      if (deleteOptions) {
        await manager
          .getRepository(JobScreeningQuestionOptionEntity)
          .softDelete({ jobScreeningQuestionId });
      }

      if (deleteIdealAnswers) {
        await manager
          .getRepository(JobScreeningIdealAnswerEntity)
          .softDelete({ jobScreeningQuestionId });
      }

      return manager
        .getRepository(JobScreeningQuestionEntity)
        .save(jobScreeningQuestion);
    });
  }

  // Drops all of the job's questions and saves the new ones in one transaction.
  async replaceAll(jobId: string, data: JobScreeningQuestionCreate[]) {
    await this.repository.manager.transaction(async (manager) => {
      // Replacements of one job run one at a time, so a second one deletes
      // the rows the first inserted instead of leaving both sets.
      await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `job_screening_questions:${jobId}`,
      ]);

      const repository = manager.getRepository(JobScreeningQuestionEntity);

      await repository.softDelete({ jobId });
      await repository.save(repository.create(data));
    });

    return this.findByJobId(jobId);
  }

  async delete(jobScreeningQuestionId: string) {
    return this.repository.softDelete({ jobScreeningQuestionId });
  }

  async deleteMany(jobScreeningQuestionIds: string[]) {
    return this.repository.softDelete({
      jobScreeningQuestionId: In(jobScreeningQuestionIds),
    });
  }

  async restore(jobScreeningQuestionId: string) {
    return this.repository.restore({ jobScreeningQuestionId });
  }

  // ====== Helper functions ======

  // undefined means no scoping (admin).
  private scopeToEmployer(
    queryBuilder: SelectQueryBuilder<JobScreeningQuestionEntity>,
    owner?: EmployerJobOwner,
  ) {
    if (owner === undefined) {
      return;
    }

    queryBuilder
      .innerJoin('jobScreeningQuestion.job', 'job')
      .andWhere(EMPLOYER_JOB_SCOPE, owner);
  }
}
