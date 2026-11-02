import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DeepPartial } from 'typeorm';

import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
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
import {
  JobScreeningQuestionAnswerValues,
  JobScreeningQuestionFindOne,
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

    if (dto.jobScreeningQuestionTypeId) {
      await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    await this.checkExistingJobScreeningQuestion({
      jobId: dto.jobId,
      question: dto.question,
    });

    const { options, idealAnswers, minValue, maxValue, ...question } = dto;

    this.validateAnswerValues(dto.questionInputType, {
      options,
      idealAnswers,
      minValue,
      maxValue,
    });

    // Item ids mean nothing on a new question, so only the values are kept.
    return this.jobScreeningQuestionRepository.create({
      ...question,
      options: options?.map(({ value, label }) => ({ value, label })),
      idealAnswers: [
        ...(idealAnswers ?? []).map(({ idealAnswer }) => ({ idealAnswer })),
        ...this.buildRangeIdealAnswer(minValue, maxValue),
      ],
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

    const { options, idealAnswers, minValue, maxValue, ...question } = dto;
    const questionInputType =
      dto.questionInputType ?? jobScreeningQuestion.questionInputType;

    // Ideal answers are written for the old input type, so they go when it
    // changes. Options go too unless the new type is radio or checkbox.
    const isInputTypeChanged =
      questionInputType !== jobScreeningQuestion.questionInputType;
    const isOptionsSent = options !== undefined;
    const isIdealAnswersSent =
      idealAnswers !== undefined ||
      minValue !== undefined ||
      maxValue !== undefined;

    if (!isOptionsSent && !isIdealAnswersSent) {
      return this.jobScreeningQuestionRepository.update(
        jobScreeningQuestion,
        question,
        {
          deleteOptions:
            isInputTypeChanged &&
            !OPTION_INPUT_TYPES.includes(questionInputType),
          deleteIdealAnswers: isInputTypeChanged,
        },
      );
    }

    const current = await this.jobScreeningQuestionRepository.findAnswers(
      jobScreeningQuestionId,
    );

    // A row with min or max is the numeric range; the rest are exact answers.
    const currentRange = current.idealAnswers.find(
      (idealAnswer) =>
        idealAnswer.minValue !== null || idealAnswer.maxValue !== null,
    );
    const currentExactAnswers = current.idealAnswers.filter(
      (idealAnswer) => idealAnswer !== currentRange,
    );

    // Values left out of the request keep their current value, unless the
    // input type changed and the old ideal answers no longer apply.
    const keepCurrentIdealAnswers = !isInputTypeChanged;
    const resolvedMinValue =
      minValue !== undefined
        ? minValue
        : keepCurrentIdealAnswers
          ? (currentRange?.minValue ?? null)
          : null;
    const resolvedMaxValue =
      maxValue !== undefined
        ? maxValue
        : keepCurrentIdealAnswers
          ? (currentRange?.maxValue ?? null)
          : null;

    this.validateAnswerValues(questionInputType, {
      options,
      idealAnswers,
      minValue: resolvedMinValue,
      maxValue: resolvedMaxValue,
    });

    // Ids must belong to this question, or the cascade would move another
    // question's rows here.
    this.checkItemIds(
      options?.map((option) => option.jobScreeningQuestionOptionId),
      current.options.map((option) => option.jobScreeningQuestionOptionId),
      'Screening question option not found',
    );
    this.checkItemIds(
      idealAnswers?.map((idealAnswer) => idealAnswer.jobScreeningIdealAnswerId),
      currentExactAnswers.map(
        (idealAnswer) => idealAnswer.jobScreeningIdealAnswerId,
      ),
      'Ideal answer not found',
    );

    // The cascade replaces a relation's rows only when the list is set, so
    // ideal answers that are kept are passed back by id.
    let nextIdealAnswers:
      DeepPartial<JobScreeningIdealAnswerEntity>[] | undefined;

    if (isIdealAnswersSent) {
      const exactAnswers =
        idealAnswers ??
        (keepCurrentIdealAnswers
          ? currentExactAnswers.map(({ jobScreeningIdealAnswerId }) => ({
              jobScreeningIdealAnswerId,
            }))
          : []);

      nextIdealAnswers = [
        ...exactAnswers,
        ...this.buildRangeIdealAnswer(
          resolvedMinValue,
          resolvedMaxValue,
          currentRange?.jobScreeningIdealAnswerId,
        ),
      ];
    }

    return this.jobScreeningQuestionRepository.update(
      jobScreeningQuestion,
      { ...question, options, idealAnswers: nextIdealAnswers },
      {
        deleteOptions:
          !isOptionsSent &&
          isInputTypeChanged &&
          !OPTION_INPUT_TYPES.includes(questionInputType),
        deleteIdealAnswers: !isIdealAnswersSent && isInputTypeChanged,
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

  // Options are only for radio and checkbox, min/max only for numeric.
  // Values must be unique within the request.
  validateAnswerValues(
    questionInputType: JobScreeningQuestionInputType,
    values: JobScreeningQuestionAnswerValues,
  ) {
    const { options, idealAnswers, minValue, maxValue } = values;
    const hasMin = minValue !== undefined && minValue !== null;
    const hasMax = maxValue !== undefined && maxValue !== null;

    if (options?.length && !OPTION_INPUT_TYPES.includes(questionInputType)) {
      throw new BadRequestException(
        'Options are only allowed for radio and checkbox questions',
      );
    }

    if (
      options &&
      new Set(options.map((option) => option.value)).size !== options.length
    ) {
      throw new BadRequestException('Option values must be unique');
    }

    if (
      idealAnswers &&
      new Set(idealAnswers.map((idealAnswer) => idealAnswer.idealAnswer))
        .size !== idealAnswers.length
    ) {
      throw new BadRequestException('Ideal answers must be unique');
    }

    if (
      (hasMin || hasMax) &&
      questionInputType !== JobScreeningQuestionInputType.NUMERIC
    ) {
      throw new BadRequestException(
        'Min and max values are only allowed for numeric questions',
      );
    }

    if (hasMin && hasMax && minValue > maxValue) {
      throw new BadRequestException(
        'Min value cannot be greater than max value',
      );
    }
  }

  checkItemIds(
    sentIds: (string | undefined)[] | undefined,
    currentIds: string[],
    message: string,
  ) {
    const unknownId = sentIds?.find((id) => id && !currentIds.includes(id));

    if (unknownId) {
      throw new BadRequestException(message);
    }
  }

  // min/max are stored as one ideal answer row with no exact answer.
  buildRangeIdealAnswer(
    minValue?: number | null,
    maxValue?: number | null,
    jobScreeningIdealAnswerId?: string,
  ): DeepPartial<JobScreeningIdealAnswerEntity>[] {
    if (
      (minValue === undefined || minValue === null) &&
      (maxValue === undefined || maxValue === null)
    ) {
      return [];
    }

    return [
      {
        jobScreeningIdealAnswerId,
        idealAnswer: null,
        minValue: minValue ?? null,
        maxValue: maxValue ?? null,
      },
    ];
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
