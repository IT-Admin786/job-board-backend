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
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionRepository } from '@/job/job-screening-questions/repository';
import {
  JobScreeningQuestionFindOne,
  JobScreeningQuestionSource,
} from '@/job/job-screening-questions/types';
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

    const source = await this.resolveQuestionSource(dto);

    await this.checkExistingJobScreeningQuestion({
      jobId: dto.jobId,
      ...this.toFindOne(source),
    });

    return this.jobScreeningQuestionRepository.create({
      ...dto,
      ...source,
    });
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

    const isSourceChanged =
      dto.jobScreeningQuestionTypeId !== undefined ||
      dto.customQuestion !== undefined ||
      dto.customQuestionInputType !== undefined;
    const source = isSourceChanged
      ? await this.resolveQuestionSource(dto, jobScreeningQuestion)
      : undefined;

    if (source) {
      await this.checkExistingJobScreeningQuestion(
        {
          jobId: jobScreeningQuestion.jobId,
          ...this.toFindOne(source),
        },
        jobScreeningQuestionId,
      );
    }

    // Only custom radio and checkbox questions store their own options, so
    // drop the ones left behind when the question moves away from that.
    if (
      source &&
      (source.jobScreeningQuestionTypeId !== null ||
        !OPTION_INPUT_TYPES.includes(
          source.customQuestionInputType as JobScreeningQuestionInputType,
        ))
    ) {
      await this.jobScreeningQuestionRepository.deleteOptions(
        jobScreeningQuestionId,
      );
    }

    return this.jobScreeningQuestionRepository.update(jobScreeningQuestion, {
      ...dto,
      ...source,
    });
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

  // A question uses either a predefined type or a custom question with its
  // input type, never both. Returns the source columns to save. On update,
  // existing fills in the custom field the request left out.
  async resolveQuestionSource(
    dto: UpdateJobScreeningQuestionDto,
    existing?: JobScreeningQuestionEntity,
  ): Promise<JobScreeningQuestionSource> {
    const hasCustom =
      dto.customQuestion !== undefined ||
      dto.customQuestionInputType !== undefined;

    if (dto.jobScreeningQuestionTypeId !== undefined && hasCustom) {
      throw new BadRequestException(
        'Choose a question type or write a custom question, not both',
      );
    }

    if (dto.jobScreeningQuestionTypeId !== undefined) {
      const jobScreeningQuestionTypeId = dto.jobScreeningQuestionTypeId;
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

      return {
        jobScreeningQuestionTypeId,
        customQuestion: null,
        customQuestionInputType: null,
      };
    }

    if (hasCustom) {
      const customQuestion = dto.customQuestion ?? existing?.customQuestion;
      const customQuestionInputType =
        dto.customQuestionInputType ?? existing?.customQuestionInputType;

      if (!customQuestion || !customQuestionInputType) {
        throw new BadRequestException(
          'A custom question needs both the question and its input type',
        );
      }

      return {
        jobScreeningQuestionTypeId: null,
        customQuestion,
        customQuestionInputType:
          customQuestionInputType as JobScreeningQuestionInputType,
      };
    }

    throw new BadRequestException(
      'Choose a question type or write a custom question',
    );
  }

  toFindOne(
    source: JobScreeningQuestionSource,
  ): Omit<JobScreeningQuestionFindOne, 'jobId'> {
    return source.jobScreeningQuestionTypeId
      ? { jobScreeningQuestionTypeId: source.jobScreeningQuestionTypeId }
      : { customQuestion: source.customQuestion ?? undefined };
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
