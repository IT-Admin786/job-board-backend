import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateJobApplicationQuestionAnswerItemDto,
  FindJobApplicationQuestionAnswerDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswerRepository } from '@/job/job-application-question-answers/repository';
import { JobApplicationQuestionAnswerCreate } from '@/job/job-application-question-answers/types';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { EmployerJobOwner } from '@/job/jobs/types';
import {
  JobScreeningQuestionInputType,
  OPTION_INPUT_TYPES,
} from '@/job/screening-questions/types';
import { validateIdealAnswer } from '@/shared/utils';

// Read methods take an optional owner. Admin calls leave it undefined to
// reach all answers; employer calls pass it to stay on the employer's jobs.
@Injectable()
export class JobApplicationQuestionAnswersService {
  constructor(
    private readonly jobApplicationQuestionAnswerRepository: JobApplicationQuestionAnswerRepository,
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

    if (jobApplicationQuestionAnswer == null) {
      throw new NotFoundException('Screening answer not found');
    }

    return jobApplicationQuestionAnswer;
  }

  async findByQuestionIds(
    jobApplicationId: string,
    jobScreeningQuestionIds: string[],
  ) {
    return this.jobApplicationQuestionAnswerRepository.findByQuestionIds(
      jobApplicationId,
      jobScreeningQuestionIds,
    );
  }

  async createMany(
    data: JobApplicationQuestionAnswerCreate[],
    manager?: EntityManager,
  ) {
    return this.jobApplicationQuestionAnswerRepository.createMany(
      data,
      manager,
    );
  }

  // ====== Helper functions ======

  // Checkbox questions take one answer per checked option, every other type
  // a single answer.
  allowsMultipleAnswers(question: JobScreeningQuestionEntity) {
    return (
      question.questionInputType === JobScreeningQuestionInputType.CHECKBOX
    );
  }

  // Unique per allowed answer, as the table's unique indexes are.
  getAnswerKey(
    question: JobScreeningQuestionEntity,
    answer: Pick<
      CreateJobApplicationQuestionAnswerItemDto,
      'jobScreeningQuestionId' | 'answerValue'
    >,
  ) {
    return this.allowsMultipleAnswers(question)
      ? `${answer.jobScreeningQuestionId}:${answer.answerValue}`
      : answer.jobScreeningQuestionId;
  }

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

    validateIdealAnswer(questionInputType, value);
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
}
