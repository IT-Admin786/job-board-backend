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
import { EmployerJobOwner } from '@/job/jobs/types';
import { validateIdealAnswer } from '@/shared/modules/job/job-screening-ideal-answers';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Every method takes an optional owner. Admin calls leave it undefined to
// reach all jobs; employer calls pass it to stay on the employer's jobs.
@Injectable()
export class JobScreeningIdealAnswersService {
  constructor(
    private readonly jobScreeningIdealAnswerRepository: JobScreeningIdealAnswerRepository,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  async findAll(dto: FindJobScreeningIdealAnswerDto, owner?: EmployerJobOwner) {
    const [jobScreeningIdealAnswers, total] =
      await this.jobScreeningIdealAnswerRepository.findAll(dto, owner);

    return { data: jobScreeningIdealAnswers, total };
  }

  async findById(jobScreeningIdealAnswerId: string, owner?: EmployerJobOwner) {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswerRepository.findById(
        jobScreeningIdealAnswerId,
        owner,
      );

    if (!jobScreeningIdealAnswer) {
      throw new NotFoundException('Ideal answer not found');
    }

    return jobScreeningIdealAnswer;
  }

  async create(
    dto: CreateJobScreeningIdealAnswerDto,
    owner?: EmployerJobOwner,
  ) {
    // findById is scoped too, so employers can only answer their own questions.

    const jobScreeningQuestion = await handleForeignKeyNotFound(
      async () =>
        await this.jobScreeningQuestionsService.findById(
          dto.jobScreeningQuestionId,
          owner,
        ),
      'Screening question not found',
    );

    validateIdealAnswer(
      jobScreeningQuestion.questionInputType,
      dto.idealAnswer,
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
    owner?: EmployerJobOwner,
  ) {
    const jobScreeningIdealAnswer = await this.findById(
      jobScreeningIdealAnswerId,
      owner,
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

  async delete(jobScreeningIdealAnswerId: string, owner?: EmployerJobOwner) {
    await this.findById(jobScreeningIdealAnswerId, owner);
    return this.jobScreeningIdealAnswerRepository.delete(
      jobScreeningIdealAnswerId,
    );
  }

  // ====== Helper functions ======
  //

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
