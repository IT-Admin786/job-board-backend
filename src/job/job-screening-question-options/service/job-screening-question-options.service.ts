import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningQuestionOptionDto,
  FindJobScreeningQuestionOptionDto,
  UpdateJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionRepository } from '@/job/job-screening-question-options/repository';
import { JobScreeningQuestionOptionFindOne } from '@/job/job-screening-question-options/types';
import { OPTION_INPUT_TYPES } from '@/job/job-screening-question-types/types';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

// Every method takes an optional owner. Admin calls leave it undefined to
// reach all jobs; employer calls pass it to stay on the employer's jobs.
@Injectable()
export class JobScreeningQuestionOptionsService {
  constructor(
    private readonly jobScreeningQuestionOptionRepository: JobScreeningQuestionOptionRepository,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  async findAll(
    dto: FindJobScreeningQuestionOptionDto,
    owner?: EmployerJobOwner,
  ) {
    const [jobScreeningQuestionOptions, total] =
      await this.jobScreeningQuestionOptionRepository.findAll(dto, owner);

    return { data: jobScreeningQuestionOptions, total };
  }

  async findById(
    jobScreeningQuestionOptionId: string,
    owner?: EmployerJobOwner,
  ) {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findById(
        jobScreeningQuestionOptionId,
        owner,
      );

    if (!jobScreeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    return jobScreeningQuestionOption;
  }

  async create(
    dto: CreateJobScreeningQuestionOptionDto,
    owner?: EmployerJobOwner,
  ) {
    await this.checkQuestion(dto.jobScreeningQuestionId, owner);
    await this.checkExistingJobScreeningQuestionOption({
      jobScreeningQuestionId: dto.jobScreeningQuestionId,
      value: dto.value,
    });

    return this.jobScreeningQuestionOptionRepository.create(dto);
  }

  async update(
    jobScreeningQuestionOptionId: string,
    dto: UpdateJobScreeningQuestionOptionDto,
    owner?: EmployerJobOwner,
  ) {
    const jobScreeningQuestionOption = await this.findById(
      jobScreeningQuestionOptionId,
      owner,
    );

    if (dto.value) {
      await this.checkExistingJobScreeningQuestionOption(
        {
          jobScreeningQuestionId:
            jobScreeningQuestionOption.jobScreeningQuestionId,
          value: dto.value,
        },
        jobScreeningQuestionOptionId,
      );
    }

    return this.jobScreeningQuestionOptionRepository.update(
      jobScreeningQuestionOption,
      dto,
    );
  }

  async delete(jobScreeningQuestionOptionId: string, owner?: EmployerJobOwner) {
    await this.findById(jobScreeningQuestionOptionId, owner);
    return this.jobScreeningQuestionOptionRepository.delete(
      jobScreeningQuestionOptionId,
    );
  }

  async restore(jobScreeningQuestionOptionId: string) {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findById(
        jobScreeningQuestionOptionId,
        undefined,
        true,
      );

    if (!jobScreeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    // The question may have been deleted or changed to a type without options
    // since this option was deleted.
    await this.checkQuestion(jobScreeningQuestionOption.jobScreeningQuestionId);

    // The unique index only covers rows that are not deleted, so the same value
    // may have been added again since this one was deleted.
    await this.checkExistingJobScreeningQuestionOption(
      {
        jobScreeningQuestionId:
          jobScreeningQuestionOption.jobScreeningQuestionId,
        value: jobScreeningQuestionOption.value,
      },
      jobScreeningQuestionOptionId,
    );

    return this.jobScreeningQuestionOptionRepository.restore(
      jobScreeningQuestionOptionId,
    );
  }

  // ====== Helper functions ======

  // Only radio and checkbox questions have options.
  async checkQuestion(
    jobScreeningQuestionId: string,
    owner?: EmployerJobOwner,
  ) {
    let jobScreeningQuestion: JobScreeningQuestionEntity | undefined;

    await handleForeignKeyNotFound(async () => {
      jobScreeningQuestion = await this.jobScreeningQuestionsService.findById(
        jobScreeningQuestionId,
        owner,
      );
    }, 'Screening question not found');

    if (
      jobScreeningQuestion &&
      !OPTION_INPUT_TYPES.includes(jobScreeningQuestion.questionInputType)
    ) {
      throw new BadRequestException(
        'Options can only be added to questions with a radio or checkbox input',
      );
    }
  }

  async checkExistingJobScreeningQuestionOption(
    dto: JobScreeningQuestionOptionFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findOne(dto, ignoreId);

    if (existingJobScreeningQuestionOption !== null) {
      throw new ConflictException(
        'An option with this value is already added to the screening question',
      );
    }
  }
}
