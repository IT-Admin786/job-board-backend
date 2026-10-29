import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningQuestionTypeOptionDto,
  FindJobScreeningQuestionTypeOptionDto,
  UpdateJobScreeningQuestionTypeOptionDto,
} from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionRepository } from '@/job/job-screening-question-type-options/repository';
import { JobScreeningQuestionTypeOptionFindOne } from '@/job/job-screening-question-type-options/types';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { OPTION_INPUT_TYPES } from '@/job/job-screening-question-types/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTypeOptionsService {
  constructor(
    private readonly jobScreeningQuestionTypeOptionRepository: JobScreeningQuestionTypeOptionRepository,
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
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
      value: dto.value,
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

    if (dto.jobScreeningQuestionTypeId || dto.value) {
      await this.checkExistingJobScreeningQuestionTypeOption(
        {
          jobScreeningQuestionTypeId:
            dto.jobScreeningQuestionTypeId ??
            jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId,
          value: dto.value ?? jobScreeningQuestionTypeOption.value,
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

    // The unique index only covers rows that are not deleted, so the same value
    // may have been added again since this one was deleted.
    await this.checkExistingJobScreeningQuestionTypeOption(
      {
        jobScreeningQuestionTypeId:
          jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId,
        value: jobScreeningQuestionTypeOption.value,
      },
      jobScreeningQuestionTypeOptionId,
    );

    return this.jobScreeningQuestionTypeOptionRepository.restore(
      jobScreeningQuestionTypeOptionId,
    );
  }

  // ====== Helper functions ======

  async checkReferences(dto: UpdateJobScreeningQuestionTypeOptionDto) {
    const { jobScreeningQuestionTypeId } = dto;

    if (jobScreeningQuestionTypeId) {
      let jobScreeningQuestionType: JobScreeningQuestionTypeEntity | undefined;

      await handleForeignKeyNotFound(async () => {
        jobScreeningQuestionType =
          await this.jobScreeningQuestionTypesService.findById(
            jobScreeningQuestionTypeId,
          );
      }, 'Screening question type not found');

      if (
        jobScreeningQuestionType &&
        !OPTION_INPUT_TYPES.includes(jobScreeningQuestionType.inputType)
      ) {
        throw new BadRequestException(
          'Options can only be added to radio or checkbox question types',
        );
      }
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
        'An option with this value is already added to the screening question type',
      );
    }
  }
}
