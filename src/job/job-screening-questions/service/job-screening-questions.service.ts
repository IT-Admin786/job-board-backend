import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import {
  JobScreeningQuestionInputType,
  OPTION_INPUT_TYPES,
} from '@/job/job-screening-question-types/types';
import {
  CreateJobScreeningQuestionDto,
  FindJobScreeningQuestionDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionRepository } from '@/job/job-screening-questions/repository';
import { JobScreeningQuestionFindOne } from '@/job/job-screening-questions/types';
import { JobEntity } from '@/job/jobs/entity';
import { JobsService } from '@/job/jobs/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Every method takes an optional schoolId. Admin calls leave it undefined to
// reach all jobs; employer calls pass their school (or null) to stay scoped.
@Injectable()
export class JobScreeningQuestionsService {
  constructor(
    private readonly jobScreeningQuestionRepository: JobScreeningQuestionRepository,
    private readonly jobsService: JobsService,
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionDto, schoolId?: string | null) {
    const [jobScreeningQuestions, total] =
      await this.jobScreeningQuestionRepository.findAll(dto, schoolId);

    return { data: jobScreeningQuestions, total };
  }

  async findOneById(jobScreeningQuestionId: string, schoolId?: string | null) {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findOneById(
        jobScreeningQuestionId,
        schoolId,
      );

    if (!jobScreeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return jobScreeningQuestion;
  }

  async findById(jobScreeningQuestionId: string, schoolId?: string | null) {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findById(
        jobScreeningQuestionId,
        schoolId,
      );

    if (!jobScreeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return jobScreeningQuestion;
  }

  async create(dto: CreateJobScreeningQuestionDto, schoolId?: string | null) {
    await this.checkJobAccess(dto.jobId, schoolId);

    if (dto.jobScreeningQuestionTypeId) {
      await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    await this.checkExistingJobScreeningQuestion({
      jobId: dto.jobId,
      question: dto.question,
    });

    return this.jobScreeningQuestionRepository.create(dto);
  }

  async update(
    jobScreeningQuestionId: string,
    dto: UpdateJobScreeningQuestionDto,
    schoolId?: string | null,
  ) {
    const jobScreeningQuestion = await this.findById(
      jobScreeningQuestionId,
      schoolId,
    );

    if (
      dto.jobScreeningQuestionTypeId &&
      dto.jobScreeningQuestionTypeId !==
        jobScreeningQuestion.jobScreeningQuestionTypeId
    ) {
      await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    if (dto.question) {
      await this.checkExistingJobScreeningQuestion(
        { jobId: jobScreeningQuestion.jobId, question: dto.question },
        jobScreeningQuestionId,
      );
    }

    // Ideal answers are written for the old input type, so they go when it
    // changes. Options go too unless the new type is radio or checkbox.
    const isInputTypeChanged =
      dto.questionInputType !== undefined &&
      dto.questionInputType !==
        (jobScreeningQuestion.questionInputType as JobScreeningQuestionInputType);

    return this.jobScreeningQuestionRepository.update(
      jobScreeningQuestion,
      dto,
      {
        deleteOptions:
          isInputTypeChanged &&
          !OPTION_INPUT_TYPES.includes(
            dto.questionInputType as JobScreeningQuestionInputType,
          ),
        deleteIdealAnswers: isInputTypeChanged,
      },
    );
  }

  async delete(jobScreeningQuestionId: string, schoolId?: string | null) {
    await this.findById(jobScreeningQuestionId, schoolId);
    return this.jobScreeningQuestionRepository.delete(jobScreeningQuestionId);
  }

  async restore(jobScreeningQuestionId: string) {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findById(
        jobScreeningQuestionId,
        undefined,
        true,
      );

    if (!jobScreeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return this.jobScreeningQuestionRepository.restore(jobScreeningQuestionId);
  }

  // ====== Helper functions ======

  async checkJobAccess(jobId: string, schoolId?: string | null) {
    let job: JobEntity | undefined;

    await handleForeignKeyNotFound(async () => {
      job = await this.jobsService.findById(jobId);
    }, 'Job not found');

    // Employers get the same message for other schools' jobs so ids don't leak.
    if (schoolId !== undefined && job?.schoolId !== schoolId) {
      throw new BadRequestException('Job not found');
    }
  }

  // The type is only a reference to the template the question was created
  // from, but new questions can't point at an inactive one.
  async checkQuestionType(jobScreeningQuestionTypeId: string) {
    let jobScreeningQuestionType: JobScreeningQuestionTypeEntity | undefined;

    await handleForeignKeyNotFound(async () => {
      jobScreeningQuestionType =
        await this.jobScreeningQuestionTypesService.findById(
          jobScreeningQuestionTypeId,
        );
    }, 'Screening question type not found');

    if (jobScreeningQuestionType?.deactivatedAt) {
      throw new BadRequestException('Screening question type is inactive');
    }
  }

  async checkExistingJobScreeningQuestion(
    dto: JobScreeningQuestionFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findOne(dto, ignoreId);

    if (existingJobScreeningQuestion !== null) {
      throw new ConflictException('This question is already added to the job');
    }
  }
}
