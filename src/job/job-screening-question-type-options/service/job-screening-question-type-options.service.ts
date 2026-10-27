import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import {
  CreateJobScreeningQuestionTypeOptionDto,
  FindJobScreeningQuestionTypeOptionDto,
  UpdateJobScreeningQuestionTypeOptionDto,
} from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionRepository } from '@/job/job-screening-question-type-options/repository';
import { JobScreeningQuestionTypeOptionFindOne } from '@/job/job-screening-question-type-options/types';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTypeOptionsService {
  constructor(
    private readonly jobScreeningQuestionTypeOptionRepository: JobScreeningQuestionTypeOptionRepository,
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTypeOptionDto) {
    const [jobScreeningQuestionTypeOptions, total] =
      await this.jobScreeningQuestionTypeOptionRepository.findAll(dto);

    return { data: jobScreeningQuestionTypeOptions, total };
  }

  async findById(jobScreeningQuestionTypeOptionId: string) {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionRepository.findById(
        jobScreeningQuestionTypeOptionId,
      );

    if (!jobScreeningQuestionTypeOption) {
      throw new NotFoundException('Screening question type option not found');
    }

    return jobScreeningQuestionTypeOption;
  }

  async create(dto: CreateJobScreeningQuestionTypeOptionDto) {
    await this.checkReferences(dto);
    await this.checkExistingJobScreeningQuestionTypeOption({
      jobScreeningQuestionTypeId: dto.jobScreeningQuestionTypeId,
      jobScreeningQuestionOptionId: dto.jobScreeningQuestionOptionId,
    });

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionTypeOptionRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    jobScreeningQuestionTypeOptionId: string,
    dto: UpdateJobScreeningQuestionTypeOptionDto,
  ) {
    const jobScreeningQuestionTypeOption = await this.findById(
      jobScreeningQuestionTypeOptionId,
    );

    await this.checkReferences(dto);

    if (dto.jobScreeningQuestionTypeId || dto.jobScreeningQuestionOptionId) {
      await this.checkExistingJobScreeningQuestionTypeOption(
        {
          jobScreeningQuestionTypeId:
            dto.jobScreeningQuestionTypeId ??
            jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId,
          jobScreeningQuestionOptionId:
            dto.jobScreeningQuestionOptionId ??
            jobScreeningQuestionTypeOption.jobScreeningQuestionOptionId,
        },
        jobScreeningQuestionTypeOptionId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionTypeOptionRepository.update(
      jobScreeningQuestionTypeOption,
      {
        ...data,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
    );
  }

  async activate(jobScreeningQuestionTypeOptionId: string) {
    const jobScreeningQuestionTypeOption = await this.findById(
      jobScreeningQuestionTypeOptionId,
    );
    return this.jobScreeningQuestionTypeOptionRepository.activate(
      jobScreeningQuestionTypeOption,
    );
  }

  async deactivate(jobScreeningQuestionTypeOptionId: string) {
    const jobScreeningQuestionTypeOption = await this.findById(
      jobScreeningQuestionTypeOptionId,
    );
    return this.jobScreeningQuestionTypeOptionRepository.deactivate(
      jobScreeningQuestionTypeOption,
    );
  }

  async delete(jobScreeningQuestionTypeOptionId: string) {
    await this.findById(jobScreeningQuestionTypeOptionId);
    return this.jobScreeningQuestionTypeOptionRepository.delete(
      jobScreeningQuestionTypeOptionId,
    );
  }

  async restore(jobScreeningQuestionTypeOptionId: string) {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionRepository.findById(
        jobScreeningQuestionTypeOptionId,
        true,
      );

    if (!jobScreeningQuestionTypeOption) {
      throw new NotFoundException('Screening question type option not found');
    }

    // The unique index only covers rows that are not deleted, so the same pair
    // may have been added again since this one was deleted.
    await this.checkExistingJobScreeningQuestionTypeOption(
      {
        jobScreeningQuestionTypeId:
          jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId,
        jobScreeningQuestionOptionId:
          jobScreeningQuestionTypeOption.jobScreeningQuestionOptionId,
      },
      jobScreeningQuestionTypeOptionId,
    );

    return this.jobScreeningQuestionTypeOptionRepository.restore(
      jobScreeningQuestionTypeOptionId,
    );
  }

  // ====== Helper functions ======

  async checkReferences(dto: UpdateJobScreeningQuestionTypeOptionDto) {
    const { jobScreeningQuestionTypeId, jobScreeningQuestionOptionId } = dto;

    if (jobScreeningQuestionTypeId) {
      await handleForeignKeyNotFound(
        async () =>
          await this.jobScreeningQuestionTypesService.findById(
            jobScreeningQuestionTypeId,
          ),
        'Screening question type not found',
      );
    }

    if (jobScreeningQuestionOptionId) {
      await handleForeignKeyNotFound(
        async () =>
          await this.jobScreeningQuestionOptionsService.findById(
            jobScreeningQuestionOptionId,
          ),
        'Screening question option not found',
      );
    }
  }

  async checkExistingJobScreeningQuestionTypeOption(
    dto: JobScreeningQuestionTypeOptionFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionRepository.findOne(
        dto,
        ignoreId,
      );

    if (existingJobScreeningQuestionTypeOption !== null) {
      throw new ConflictException(
        'This option is already added to the screening question type',
      );
    }
  }
}
