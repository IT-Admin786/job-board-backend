import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningIdealAnswerDto,
  FindJobScreeningIdealAnswerDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';
import { JobScreeningIdealAnswerRepository } from '@/job/job-screening-ideal-answers/repository';
import {
  JobScreeningIdealAnswerFindOne,
  JobScreeningIdealAnswerValues,
} from '@/job/job-screening-ideal-answers/types';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Every method takes an optional schoolId. Admin calls leave it undefined to
// reach all jobs; employer calls pass their school (or null) to stay scoped.
@Injectable()
export class JobScreeningIdealAnswersService {
  constructor(
    private readonly jobScreeningIdealAnswerRepository: JobScreeningIdealAnswerRepository,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  async findAll(dto: FindJobScreeningIdealAnswerDto, schoolId?: string | null) {
    const [jobScreeningIdealAnswers, total] =
      await this.jobScreeningIdealAnswerRepository.findAll(dto, schoolId);

    return { data: jobScreeningIdealAnswers, total };
  }

  async findById(jobScreeningIdealAnswerId: string, schoolId?: string | null) {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswerRepository.findById(
        jobScreeningIdealAnswerId,
        schoolId,
      );

    if (!jobScreeningIdealAnswer) {
      throw new NotFoundException('Ideal answer not found');
    }

    return jobScreeningIdealAnswer;
  }

  async create(
    dto: CreateJobScreeningIdealAnswerDto,
    schoolId?: string | null,
  ) {
    // findById is scoped too, so employers can only answer their own questions.
    const jobScreeningQuestion = await handleForeignKeyNotFound(
      async () =>
        await this.jobScreeningQuestionsService.findById(
          dto.jobScreeningQuestionId,
          schoolId,
        ),
      'Screening question not found',
    );

    this.validateIdealAnswerValues(jobScreeningQuestion.questionInputType, dto);

    if (dto.idealAnswer) {
      await this.checkExistingJobScreeningIdealAnswer({
        jobScreeningQuestionId: dto.jobScreeningQuestionId,
        idealAnswer: dto.idealAnswer,
      });
    }

    return this.jobScreeningIdealAnswerRepository.create(dto);
  }

  async update(
    jobScreeningIdealAnswerId: string,
    dto: UpdateJobScreeningIdealAnswerDto,
    schoolId?: string | null,
  ) {
    const jobScreeningIdealAnswer = await this.findById(
      jobScreeningIdealAnswerId,
      schoolId,
    );

    const jobScreeningQuestion =
      await this.jobScreeningQuestionsService.findById(
        jobScreeningIdealAnswer.jobScreeningQuestionId,
        schoolId,
      );

    // Validate the values the record will have after the update.
    this.validateIdealAnswerValues(jobScreeningQuestion.questionInputType, {
      idealAnswer:
        dto.idealAnswer !== undefined
          ? dto.idealAnswer
          : jobScreeningIdealAnswer.idealAnswer,
      minValue:
        dto.minValue !== undefined
          ? dto.minValue
          : jobScreeningIdealAnswer.minValue,
      maxValue:
        dto.maxValue !== undefined
          ? dto.maxValue
          : jobScreeningIdealAnswer.maxValue,
    });

    if (dto.idealAnswer) {
      await this.checkExistingJobScreeningIdealAnswer(
        {
          jobScreeningQuestionId:
            jobScreeningIdealAnswer.jobScreeningQuestionId,
          idealAnswer: dto.idealAnswer,
        },
        jobScreeningIdealAnswerId,
      );
    }

    return this.jobScreeningIdealAnswerRepository.update(
      jobScreeningIdealAnswer,
      dto,
    );
  }

  async delete(jobScreeningIdealAnswerId: string, schoolId?: string | null) {
    await this.findById(jobScreeningIdealAnswerId, schoolId);
    return this.jobScreeningIdealAnswerRepository.delete(
      jobScreeningIdealAnswerId,
    );
  }

  // ====== Helper functions ======

  // Numeric questions accept an exact answer and/or a min/max range.
  // Other input types need an exact answer and no range.
  validateIdealAnswerValues(
    questionInputType: JobScreeningQuestionInputType,
    values: JobScreeningIdealAnswerValues,
  ) {
    const { idealAnswer, minValue, maxValue } = values;
    const hasMin = minValue !== undefined && minValue !== null;
    const hasMax = maxValue !== undefined && maxValue !== null;

    if (questionInputType !== JobScreeningQuestionInputType.NUMERIC) {
      if (hasMin || hasMax) {
        throw new BadRequestException(
          'Min and max values are only allowed for numeric questions',
        );
      }

      if (!idealAnswer) {
        throw new BadRequestException('Ideal answer is required');
      }

      return;
    }

    if (!idealAnswer && !hasMin && !hasMax) {
      throw new BadRequestException(
        'Provide an ideal answer or a min/max value',
      );
    }

    if (hasMin && hasMax && minValue > maxValue) {
      throw new BadRequestException(
        'Min value cannot be greater than max value',
      );
    }
  }

  async checkExistingJobScreeningIdealAnswer(
    dto: JobScreeningIdealAnswerFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswerRepository.findOne(dto, ignoreId);

    if (existingJobScreeningIdealAnswer !== null) {
      throw new ConflictException(
        'This ideal answer is already added to the screening question',
      );
    }
  }
}
