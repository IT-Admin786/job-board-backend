import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobApplicationQuestionAnswerDto,
  FindJobApplicationQuestionAnswerDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswerRepository } from '@/job/job-application-question-answers/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import {
  JobScreeningQuestionInputType,
  OPTION_INPUT_TYPES,
} from '@/job/job-screening-question-types/types';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Read methods take an optional owner. Admin calls leave it undefined to
// reach all answers; employer calls pass it to stay on the employer's jobs.
@Injectable()
export class JobApplicationQuestionAnswersService {
  constructor(
    private readonly jobApplicationQuestionAnswerRepository: JobApplicationQuestionAnswerRepository,
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  async findAll(
    dto: FindJobApplicationQuestionAnswerDto,
    owner?: EmployerJobOwner,
  ) {
    const [jobApplicationQuestionAnswers, total] =
      await this.jobApplicationQuestionAnswerRepository.findAll(dto, owner);

    return { data: jobApplicationQuestionAnswers, total };
  }

  async findById(
    jobApplicationQuestionAnswerId: string,
    owner?: EmployerJobOwner,
  ) {
    const jobApplicationQuestionAnswer =
      await this.jobApplicationQuestionAnswerRepository.findById(
        jobApplicationQuestionAnswerId,
        owner,
      );

    if (!jobApplicationQuestionAnswer) {
      throw new NotFoundException('Screening answer not found');
    }

    return jobApplicationQuestionAnswer;
  }

  async create(dto: CreateJobApplicationQuestionAnswerDto) {
    const jobApplication = await handleForeignKeyNotFound(
      async () =>
        await this.jobApplicationsService.findById(dto.jobApplicationId),
      'Job application not found',
    );

    // Loaded with its options and ideal answers.
    const question = await handleForeignKeyNotFound(
      async () =>
        await this.jobScreeningQuestionsService.findOneById(
          dto.jobScreeningQuestionId,
        ),
      'Screening question not found',
    );

    if (question.jobId !== jobApplication.jobId) {
      throw new BadRequestException(
        'Screening question does not belong to the job of this application',
      );
    }

    this.validateAnswerValue(question, dto.answerValue);

    await this.checkExistingJobApplicationQuestionAnswer(question, dto);

    return this.jobApplicationQuestionAnswerRepository.create({
      ...dto,
      isIdeal: this.isIdealAnswer(question, dto.answerValue),
    });
  }

  // ====== Helper functions ======

  validateAnswerValue(question: JobScreeningQuestionEntity, value: string) {
    const { questionInputType } = question;

    if (OPTION_INPUT_TYPES.includes(questionInputType)) {
      if (!question.options.some((option) => option.value === value)) {
        throw new BadRequestException(
          'Answer must be one of the question options',
        );
      }

      return;
    }

    if (
      questionInputType === JobScreeningQuestionInputType.NUMERIC &&
      (value.trim() === '' || !Number.isFinite(Number(value)))
    ) {
      throw new BadRequestException('Answer must be a number');
    }

    if (
      questionInputType === JobScreeningQuestionInputType.BOOLEAN &&
      value !== 'true' &&
      value !== 'false'
    ) {
      throw new BadRequestException('Answer must be true or false');
    }

    if (
      questionInputType === JobScreeningQuestionInputType.DATE &&
      Number.isNaN(Date.parse(value))
    ) {
      throw new BadRequestException('Answer must be a valid date');
    }
  }

  // A numeric question with a min or max is ideal when the answer is in
  // range. Otherwise the answer must equal one of the ideal answers.
  isIdealAnswer(question: JobScreeningQuestionEntity, value: string) {
    const { minValue, maxValue } = question;
    const hasRange = minValue !== null || maxValue !== null;

    if (
      question.questionInputType === JobScreeningQuestionInputType.NUMERIC &&
      hasRange
    ) {
      const answer = Number(value);

      return (
        (minValue === null || answer >= minValue) &&
        (maxValue === null || answer <= maxValue)
      );
    }

    return question.idealAnswers.some(
      (idealAnswer) => idealAnswer.idealAnswer === value,
    );
  }

  // Checkbox questions take one answer per checked option, so only the same
  // option twice is a duplicate. Every other type takes a single answer.
  async checkExistingJobApplicationQuestionAnswer(
    question: JobScreeningQuestionEntity,
    dto: CreateJobApplicationQuestionAnswerDto,
  ) {
    const isCheckbox =
      question.questionInputType === JobScreeningQuestionInputType.CHECKBOX;

    const existingJobApplicationQuestionAnswer =
      await this.jobApplicationQuestionAnswerRepository.findOne({
        jobApplicationId: dto.jobApplicationId,
        jobScreeningQuestionId: dto.jobScreeningQuestionId,
        answerValue: isCheckbox ? dto.answerValue : undefined,
      });

    if (existingJobApplicationQuestionAnswer !== null) {
      throw new ConflictException(
        isCheckbox
          ? 'This option is already selected for the screening question'
          : 'This screening question is already answered',
      );
    }
  }
}
