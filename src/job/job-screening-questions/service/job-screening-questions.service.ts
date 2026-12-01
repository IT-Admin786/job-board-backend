import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileScreeningQuestionsService } from '@/job/job-profile-screening-questions/service';
import {
  CreateJobScreeningQuestionDto,
  CreateManyJobScreeningQuestionsDto,
  DeleteManyJobScreeningQuestionsDto,
  FindJobScreeningQuestionDto,
  ReplaceJobProfileScreeningQuestionsDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionRepository } from '@/job/job-screening-questions/repository';
import {
  JobScreeningQuestionAnswerValues,
  JobScreeningQuestionCreate,
  JobScreeningQuestionCreateAnswerValues,
  JobScreeningQuestionFindOne,
} from '@/job/job-screening-questions/types';
import { JobEntity } from '@/job/jobs/entity';
import { JobsService } from '@/job/jobs/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import { isEmployerJobOwner } from '@/job/jobs/utils';
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import {
  JobScreeningQuestionInputType,
  OPTION_INPUT_TYPES,
} from '@/job/screening-questions/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Every method takes an optional owner. Admin calls leave it undefined to
// reach all jobs; employer calls pass it to stay on the employer's jobs.
@Injectable()
export class JobScreeningQuestionsService {
  constructor(
    private readonly jobScreeningQuestionRepository: JobScreeningQuestionRepository,
    private readonly jobsService: JobsService,
    private readonly screeningQuestionsService: ScreeningQuestionsService,
    private readonly jobProfileScreeningQuestionsService: JobProfileScreeningQuestionsService,
  ) {}

  async findByJobId(jobId: string) {
    return this.jobScreeningQuestionRepository.findByJobId(jobId);
  }

  async findAll(dto: FindJobScreeningQuestionDto, owner?: EmployerJobOwner) {
    const [jobScreeningQuestions, total] =
      await this.jobScreeningQuestionRepository.findAll(dto, owner);

    return { data: jobScreeningQuestions, total };
  }

  async findOneById(jobScreeningQuestionId: string, owner?: EmployerJobOwner) {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findOneById(
        jobScreeningQuestionId,
        owner,
      );

    if (!jobScreeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return jobScreeningQuestion;
  }

  async findByIds(jobScreeningQuestionIds: string[], jobApplicationId: string) {
    return this.jobScreeningQuestionRepository.findByIds(
      jobScreeningQuestionIds,
      jobApplicationId,
    );
  }

  async findForApplicant(jobId: string) {
    return this.jobScreeningQuestionRepository.findForApplicant(jobId);
  }

  async findById(jobScreeningQuestionId: string, owner?: EmployerJobOwner) {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionRepository.findById(
        jobScreeningQuestionId,
        owner,
      );

    if (!jobScreeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return jobScreeningQuestion;
  }

  async create(dto: CreateJobScreeningQuestionDto, owner?: EmployerJobOwner) {
    await this.checkJobAccess(dto.jobId, owner);

    if (dto.screeningQuestionId) {
      await this.checkQuestion([dto.screeningQuestionId]);
    }

    await this.checkExistingJobScreeningQuestion({
      jobId: dto.jobId,
      question: dto.question,
    });

    const { options, idealAnswers, ...question } = dto;

    this.validateAnswerValues(dto.questionInputType, {
      options,
      idealAnswers,
      minValue: dto.minValue,
      maxValue: dto.maxValue,
    });

    // Item ids mean nothing on a new question, so only the values are kept.
    return this.jobScreeningQuestionRepository.create({
      ...question,
      options: options?.map(({ value, label }) => ({ value, label })),
      idealAnswers: idealAnswers?.map(({ idealAnswer }) => ({ idealAnswer })),
    });
  }

  async createMany(
    dto: CreateManyJobScreeningQuestionsDto,
    owner?: EmployerJobOwner,
  ) {
    const { jobId, questions } = dto;

    await this.checkJobAccess(jobId, owner);

    await this.checkQuestion(
      questions.flatMap(({ screeningQuestionId }) =>
        screeningQuestionId ? [screeningQuestionId] : [],
      ),
    );

    const wordings = questions.map(({ question }) => question);

    if (new Set(wordings).size !== wordings.length) {
      throw new BadRequestException('Questions must be unique');
    }

    const existingQuestions =
      await this.jobScreeningQuestionRepository.findByQuestions(
        jobId,
        wordings,
      );

    if (existingQuestions.length > 0) {
      throw new ConflictException(
        `This question is already added to the job: ${existingQuestions[0].question}`,
      );
    }

    // Item ids mean nothing on a new question, so only the values are kept.
    const data = questions.map(({ options, idealAnswers, ...question }) => {
      this.validateAnswerValues(question.questionInputType, {
        options,
        idealAnswers,
        minValue: question.minValue,
        maxValue: question.maxValue,
      });

      return {
        ...question,
        jobId,
        options: options?.map(({ value, label }) => ({ value, label })),
        idealAnswers: idealAnswers?.map(({ idealAnswer }) => ({
          idealAnswer,
        })),
      };
    });

    return this.jobScreeningQuestionRepository.createMany(data);
  }

  // Swaps the job's questions added from a screening question for the job
  // profile's questions, in one transaction. The employer's own questions are
  // kept, and profile questions worded like one of them are skipped.
  async replaceWithJobProfile(
    dto: ReplaceJobProfileScreeningQuestionsDto,
    owner?: EmployerJobOwner,
  ) {
    const { jobId, jobProfileId } = dto;

    await this.checkJobAccess(jobId, owner);

    const [jobQuestions, profileQuestions] = await Promise.all([
      this.jobScreeningQuestionRepository.findByJobId(jobId),
      this.jobProfileScreeningQuestionsService.findActiveByJobProfileId(
        jobProfileId,
      ),
    ]);

    const addedWordings = new Set(
      jobQuestions
        .filter(({ screeningQuestionId }) => !screeningQuestionId)
        .map(({ question }) => question),
    );

    const data = profileQuestions.flatMap((profileQuestion) => {
      const question = this.getJobProfileQuestionData(jobId, profileQuestion);

      if (!question || addedWordings.has(question.question)) {
        return [];
      }

      addedWordings.add(question.question);

      return [question];
    });

    return this.jobScreeningQuestionRepository.replaceSuggested(jobId, data);
  }

  async update(
    jobScreeningQuestionId: string,
    dto: UpdateJobScreeningQuestionDto,
    owner?: EmployerJobOwner,
  ) {
    const jobScreeningQuestion = await this.findById(
      jobScreeningQuestionId,
      owner,
    );

    if (
      dto.screeningQuestionId &&
      dto.screeningQuestionId !== jobScreeningQuestion.screeningQuestionId
    ) {
      await this.checkQuestion([dto.screeningQuestionId]);
    }

    if (dto.question) {
      await this.checkExistingJobScreeningQuestion(
        { jobId: jobScreeningQuestion.jobId, question: dto.question },
        jobScreeningQuestionId,
      );
    }

    const { options, idealAnswers, ...question } = dto;
    const questionInputType =
      dto.questionInputType ?? jobScreeningQuestion.questionInputType;

    // Ideal answers and the min/max range are written for the old input
    // type, so they go when it changes. Options go too unless the new type
    // is radio or checkbox.
    const isInputTypeChanged =
      questionInputType !== jobScreeningQuestion.questionInputType;
    const isOptionsSent = options !== undefined;
    const isIdealAnswersSent = idealAnswers !== undefined;

    const minValue =
      dto.minValue !== undefined
        ? dto.minValue
        : isInputTypeChanged
          ? null
          : jobScreeningQuestion.minValue;
    const maxValue =
      dto.maxValue !== undefined
        ? dto.maxValue
        : isInputTypeChanged
          ? null
          : jobScreeningQuestion.maxValue;

    this.validateAnswerValues(questionInputType, {
      options,
      idealAnswers,
      minValue,
      maxValue,
    });

    const deleteFlags = {
      deleteOptions:
        !isOptionsSent &&
        isInputTypeChanged &&
        !OPTION_INPUT_TYPES.includes(questionInputType),
      deleteIdealAnswers: !isIdealAnswersSent && isInputTypeChanged,
    };

    if (!isOptionsSent && !isIdealAnswersSent) {
      return this.jobScreeningQuestionRepository.update(
        jobScreeningQuestion,
        { ...question, minValue, maxValue },
        deleteFlags,
      );
    }

    const current = await this.jobScreeningQuestionRepository.findAnswers(
      jobScreeningQuestionId,
    );

    // Ids must belong to this question, or the cascade would move another
    // question's rows here.
    this.checkItemIds(
      options?.map((option) => option.jobScreeningQuestionOptionId),
      current.options.map((option) => option.jobScreeningQuestionOptionId),
      'Screening question option not found',
    );
    this.checkItemIds(
      idealAnswers?.map((idealAnswer) => idealAnswer.jobScreeningIdealAnswerId),
      current.idealAnswers.map(
        (idealAnswer) => idealAnswer.jobScreeningIdealAnswerId,
      ),
      'Ideal answer not found',
    );

    return this.jobScreeningQuestionRepository.update(
      jobScreeningQuestion,
      { ...question, minValue, maxValue, options, idealAnswers },
      deleteFlags,
    );
  }

  async delete(jobScreeningQuestionId: string, owner?: EmployerJobOwner) {
    await this.findById(jobScreeningQuestionId, owner);
    return this.jobScreeningQuestionRepository.delete(jobScreeningQuestionId);
  }

  // Every id must be found, and on the owner's jobs, or nothing is deleted.
  async deleteMany(
    dto: DeleteManyJobScreeningQuestionsDto,
    owner?: EmployerJobOwner,
  ) {
    const jobScreeningQuestionIds = [...new Set(dto.jobScreeningQuestionIds)];
    const jobScreeningQuestions =
      await this.jobScreeningQuestionRepository.findByIdsForEmployer(
        jobScreeningQuestionIds,
        owner,
      );

    if (jobScreeningQuestions.length !== jobScreeningQuestionIds.length) {
      throw new NotFoundException('Screening question not found');
    }

    return this.jobScreeningQuestionRepository.deleteMany(
      jobScreeningQuestionIds,
    );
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

  // A job profile question as a new job question. Options keep their label as
  // the value, the way the employer wizard saves them, so ideal answers stored
  // as option values become labels. A numeric ideal answer is the lowest
  // accepted value, and a boolean one becomes yes or no. Date questions, and
  // ones that fail validation, are left out.
  getJobProfileQuestionData(
    jobId: string,
    profileQuestion: JobProfileScreeningQuestionEntity,
  ): JobScreeningQuestionCreate | null {
    const { screeningQuestion, dealBreaker } = profileQuestion;
    const { inputType, options } = screeningQuestion;
    const idealAnswers = profileQuestion.idealAnswers.map(
      ({ idealAnswer }) => idealAnswer,
    );
    let answerValues: JobScreeningQuestionCreateAnswerValues;

    switch (inputType) {
      case JobScreeningQuestionInputType.RADIO:
      case JobScreeningQuestionInputType.CHECKBOX:
        answerValues = {
          options: options.map(({ label }) => ({ value: label, label })),
          idealAnswers: idealAnswers.map((idealAnswer) => ({
            idealAnswer:
              options.find(({ value }) => value === idealAnswer)?.label ??
              idealAnswer,
          })),
        };
        break;
      case JobScreeningQuestionInputType.NUMERIC: {
        const minValue = Number.parseInt(idealAnswers[0] ?? '', 10);

        answerValues = {
          minValue: Number.isNaN(minValue) ? null : minValue,
          maxValue: null,
          idealAnswers: [],
        };
        break;
      }
      case JobScreeningQuestionInputType.BOOLEAN:
        answerValues = {
          idealAnswers: [
            { idealAnswer: idealAnswers[0] === 'false' ? 'no' : 'yes' },
          ],
        };
        break;
      default:
        return null;
    }

    try {
      this.validateAnswerValues(inputType, answerValues);
    } catch {
      return null;
    }

    return {
      ...answerValues,
      jobId,
      screeningQuestionId: screeningQuestion.screeningQuestionId,
      question: screeningQuestion.question,
      questionInputType: inputType,
      dealBreaker,
      isRequired: true,
    };
  }

  async checkJobAccess(jobId: string, owner?: EmployerJobOwner) {
    let job: JobEntity | undefined;

    await handleForeignKeyNotFound(async () => {
      job = await this.jobsService.findById(jobId);
    }, 'Job not found');

    // Employers get the same message for jobs they don't own so ids don't leak.
    if (owner !== undefined && (!job || !isEmployerJobOwner(owner, job))) {
      throw new BadRequestException('Job not found');
    }
  }

  // The type is only a reference to the template the question was created
  // from, but new questions can't point at an inactive one.
  async checkQuestion(screeningQuestionIds: string[]) {
    const uniqueIds = [...new Set(screeningQuestionIds)];

    if (uniqueIds.length === 0) {
      return;
    }

    const screeningQuestions =
      await this.screeningQuestionsService.findByIds(uniqueIds);

    if (screeningQuestions.length !== uniqueIds.length) {
      throw new BadRequestException('Screening question not found');
    }

    if (screeningQuestions.some((type) => type.deactivatedAt)) {
      throw new BadRequestException('Screening question is inactive');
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
