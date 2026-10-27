import {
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
import { JobScreeningIdealAnswerFindOne } from '@/job/job-screening-ideal-answers/types';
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
    await handleForeignKeyNotFound(
      async () =>
        await this.jobScreeningQuestionsService.findById(
          dto.jobScreeningQuestionId,
          schoolId,
        ),
      'Screening question not found',
    );

    await this.checkExistingJobScreeningIdealAnswer({
      jobScreeningQuestionId: dto.jobScreeningQuestionId,
      idealAnswer: dto.idealAnswer,
    });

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

  async restore(jobScreeningIdealAnswerId: string) {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswerRepository.findById(
        jobScreeningIdealAnswerId,
        undefined,
        true,
      );

    if (!jobScreeningIdealAnswer) {
      throw new NotFoundException('Ideal answer not found');
    }

    // The same answer may have been added again since this one was deleted.
    await this.checkExistingJobScreeningIdealAnswer(
      {
        jobScreeningQuestionId: jobScreeningIdealAnswer.jobScreeningQuestionId,
        idealAnswer: jobScreeningIdealAnswer.idealAnswer,
      },
      jobScreeningIdealAnswerId,
    );

    return this.jobScreeningIdealAnswerRepository.restore(
      jobScreeningIdealAnswerId,
    );
  }

  // ====== Helper functions ======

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
