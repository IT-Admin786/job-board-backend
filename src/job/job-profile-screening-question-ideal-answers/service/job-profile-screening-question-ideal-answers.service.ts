import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobProfileScreeningQuestionIdealAnswerDto,
  FindJobProfileScreeningQuestionIdealAnswerDto,
  UpdateJobProfileScreeningQuestionIdealAnswerDto,
} from '@/job/job-profile-screening-question-ideal-answers/dto';
import { JobProfileScreeningQuestionIdealAnswersRepository } from '@/job/job-profile-screening-question-ideal-answers/repository';
import { JobProfileScreeningQuestionIdealAnswerFindOne } from '@/job/job-profile-screening-question-ideal-answers/types';
import { JobProfileScreeningQuestionsService } from '@/job/job-profile-screening-questions/service';
import { UNIQUE_CONSTRAINT_MESSAGES } from '@/shared/constants';
import { handleForeignKeyNotFound, validateIdealAnswer } from '@/shared/utils';

// Same message DatabaseConflictExceptionFilter sends when the unique index itself
// rejects a duplicate (a concurrent insert that slipped past checkExisting).
const IDEAL_ANSWER_CONFLICT_MESSAGE =
  UNIQUE_CONSTRAINT_MESSAGES.UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS;

@Injectable()
export class JobProfileScreeningQuestionIdealAnswersService {
  constructor(
    private readonly idealAnswersRepository: JobProfileScreeningQuestionIdealAnswersRepository,
    private readonly jobProfileScreeningQuestionsService: JobProfileScreeningQuestionsService,
  ) {}

  async findAll(dto: FindJobProfileScreeningQuestionIdealAnswerDto) {
    const [idealAnswers, total] =
      await this.idealAnswersRepository.findAll(dto);

    return { data: idealAnswers, total };
  }

  async findOneById(jobProfileScreeningQuestionIdealAnswerId: string) {
    const idealAnswer = await this.idealAnswersRepository.findOneById(
      jobProfileScreeningQuestionIdealAnswerId,
    );

    if (!idealAnswer) {
      throw new NotFoundException('Ideal answer not found');
    }

    return idealAnswer;
  }

  async create(dto: CreateJobProfileScreeningQuestionIdealAnswerDto) {
    const jobProfileScreeningQuestion = await handleForeignKeyNotFound(
      async () =>
        await this.jobProfileScreeningQuestionsService.findOneById(
          dto.jobProfileScreeningQuestionId,
        ),
      'Job profile screening question not found',
    );

    validateIdealAnswer(
      jobProfileScreeningQuestion.screeningQuestion.inputType,
      dto.idealAnswer,
    );

    await this.checkExisting({
      jobProfileScreeningQuestionId: dto.jobProfileScreeningQuestionId,
      idealAnswer: dto.idealAnswer,
    });

    return this.idealAnswersRepository.create(dto);
  }

  async update(
    jobProfileScreeningQuestionIdealAnswerId: string,
    dto: UpdateJobProfileScreeningQuestionIdealAnswerDto,
  ) {
    const idealAnswer = await this.findOneById(
      jobProfileScreeningQuestionIdealAnswerId,
    );

    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.findOneById(
        idealAnswer.jobProfileScreeningQuestionId,
      );

    validateIdealAnswer(
      jobProfileScreeningQuestion.screeningQuestion.inputType,
      dto.idealAnswer,
    );

    await this.checkExisting({
      jobProfileScreeningQuestionId: idealAnswer.jobProfileScreeningQuestionId,
      idealAnswer: dto.idealAnswer,
      ignoreId: jobProfileScreeningQuestionIdealAnswerId,
    });

    return this.idealAnswersRepository.update(idealAnswer, dto);
  }

  // Hard delete: the row is removed and cannot be restored.
  async remove(jobProfileScreeningQuestionIdealAnswerId: string) {
    await this.findOneById(jobProfileScreeningQuestionIdealAnswerId);

    return this.idealAnswersRepository.remove(
      jobProfileScreeningQuestionIdealAnswerId,
    );
  }

  // utils
  private async checkExisting(
    dto: JobProfileScreeningQuestionIdealAnswerFindOne,
  ) {
    const existing = await this.idealAnswersRepository.findOne(dto);

    if (existing) {
      throw new ConflictException(IDEAL_ANSWER_CONFLICT_MESSAGE);
    }
  }
}
