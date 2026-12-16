import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobApplicationQuestionAnswerDto,
  CreateJobApplicationQuestionAnswerItemDto,
  CreateManyJobApplicationQuestionAnswersDto,
  FindJobApplicationQuestionAnswerDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswerRepository } from '@/job/job-application-question-answers/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import {
  JobScreeningQuestionInputType,
  OPTION_INPUT_TYPES,
} from '@/job/screening-questions/types';
import { handleForeignKeyNotFound, validateIdealAnswer } from '@/shared/utils';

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

    if (jobApplicationQuestionAnswer == null) {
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

    this.jobApplicationsService.checkIsDraft(jobApplication);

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

  // Saves the candidate's answers and submits the application. Optional
  // questions can be skipped, so answers may be empty.
  async createMany(dto: CreateManyJobApplicationQuestionAnswersDto) {
    const { jobApplicationId, answers } = dto;

    const jobApplication = await handleForeignKeyNotFound(
      async () => await this.jobApplicationsService.findById(jobApplicationId),
      'Job application not found',
    );

    this.jobApplicationsService.checkIsDraft(jobApplication);
    await this.jobApplicationsService.findJobOpenToApply(jobApplication.jobId);
    // Saving the answers submits the application, so it has to be complete
    // before any answer is saved.
    await this.jobApplicationsService.checkIsComplete({
      ...jobApplication,
      hasResume: jobApplication.resumeId != null,
    });

    // Loaded with their options and ideal answers.
    const questions = await this.jobScreeningQuestionsService.findByJobId(
      jobApplication.jobId,
    );
    const questionsById = new Map(
      questions.map((question) => [question.jobScreeningQuestionId, question]),
    );

    const answerKeys = new Set<string>();

    const data = answers.map((answer) => {
      const question = questionsById.get(answer.jobScreeningQuestionId);

      if (question == null) {
        throw new BadRequestException(
          'Screening question does not belong to the job of this application',
        );
      }

      this.validateAnswerValue(question, answer.answerValue);

      const answerKey = this.getAnswerKey(question, answer);

      if (answerKeys.has(answerKey)) {
        throw new BadRequestException(
          'A screening question is answered more than once',
        );
      }

      answerKeys.add(answerKey);

      return {
        ...answer,
        jobApplicationId,
        isIdeal: this.isIdealAnswer(question, answer.answerValue),
      };
    });

    const existingAnswers =
      await this.jobApplicationQuestionAnswerRepository.findByQuestionIds(
        jobApplicationId,
        [...questionsById.keys()],
      );

    const isAlreadyAnswered = existingAnswers.some((existingAnswer) => {
      const question = questionsById.get(existingAnswer.jobScreeningQuestionId);

      return (
        question != null &&
        answerKeys.has(this.getAnswerKey(question, existingAnswer))
      );
    });

    if (isAlreadyAnswered) {
      throw new ConflictException(
        'A screening question in the request is already answered',
      );
    }

    // Answers saved on an earlier attempt count towards the required ones.
    const answeredQuestionIds = new Set(
      [...existingAnswers, ...answers].map(
        (answer) => answer.jobScreeningQuestionId,
      ),
    );
    const isRequiredUnanswered = questions.some(
      (question) =>
        question.isRequired &&
        !answeredQuestionIds.has(question.jobScreeningQuestionId),
    );

    if (isRequiredUnanswered) {
      throw new BadRequestException('Answer every required screening question');
    }

    // This call completes the application, so it is submitted once the
    // answers are saved.
    const savedAnswers =
      data.length !== 0
        ? await this.jobApplicationQuestionAnswerRepository.createMany(data)
        : [];

    await this.jobApplicationsService.submit(jobApplicationId);

    return savedAnswers;
  }

  // ====== Helper functions ======

  // Checkbox questions take one answer per checked option, every other type
  // a single answer, so this key is unique per allowed answer.
  getAnswerKey(
    question: JobScreeningQuestionEntity,
    answer: Pick<
      CreateJobApplicationQuestionAnswerItemDto,
      'jobScreeningQuestionId' | 'answerValue'
    >,
  ) {
    return question.questionInputType === JobScreeningQuestionInputType.CHECKBOX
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
