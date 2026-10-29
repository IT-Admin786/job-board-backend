import {
  BadRequestException,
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
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { OPTION_INPUT_TYPES } from '@/job/job-screening-question-types/types';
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
    const { jobScreeningQuestionTypeId, value, label, deactivated } = dto;

    await this.checkReferences({ jobScreeningQuestionTypeId });

    // Options are shared between types, so reuse the one with the same value.
    const jobScreeningQuestionOption =
      (await this.jobScreeningQuestionOptionsService.findByValue(value)) ??
      (await this.jobScreeningQuestionOptionsService.create({ value, label }));

    await this.checkExistingJobScreeningQuestionTypeOption({
      jobScreeningQuestionTypeId,
      jobScreeningQuestionOptionId:
        jobScreeningQuestionOption.jobScreeningQuestionOptionId,
    });

    return this.jobScreeningQuestionTypeOptionRepository.create({
      jobScreeningQuestionTypeId,
      jobScreeningQuestionOptionId:
        jobScreeningQuestionOption.jobScreeningQuestionOptionId,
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

    const { jobScreeningQuestionTypeId, value, label, deactivated } = dto;

    await this.checkReferences({ jobScreeningQuestionTypeId });

    let { jobScreeningQuestionOptionId } = jobScreeningQuestionTypeOption;
    let labelToUpdate: string | undefined;

    if (value !== undefined || label !== undefined) {
      const currentOption =
        await this.jobScreeningQuestionOptionsService.findById(
          jobScreeningQuestionOptionId,
        );

      if (value !== undefined && value !== currentOption.value) {
        // Options are shared between types, so a new value links this type to
        // the option with that value instead of renaming the shared option.
        const jobScreeningQuestionOption =
          (await this.jobScreeningQuestionOptionsService.findByValue(value)) ??
          (await this.jobScreeningQuestionOptionsService.create({
            value,
            label: label ?? currentOption.label,
          }));

        jobScreeningQuestionOptionId =
          jobScreeningQuestionOption.jobScreeningQuestionOptionId;
      } else if (label !== undefined && label !== currentOption.label) {
        labelToUpdate = label;
      }
    }

    if (
      jobScreeningQuestionTypeId ||
      jobScreeningQuestionOptionId !==
        jobScreeningQuestionTypeOption.jobScreeningQuestionOptionId
    ) {
      await this.checkExistingJobScreeningQuestionTypeOption(
        {
          jobScreeningQuestionTypeId:
            jobScreeningQuestionTypeId ??
            jobScreeningQuestionTypeOption.jobScreeningQuestionTypeId,
          jobScreeningQuestionOptionId,
        },
        jobScreeningQuestionTypeOptionId,
      );
    }

    if (labelToUpdate !== undefined) {
      await this.jobScreeningQuestionOptionsService.update(
        jobScreeningQuestionOptionId,
        { label: labelToUpdate },
      );
    }

    return this.jobScreeningQuestionTypeOptionRepository.update(
      jobScreeningQuestionTypeOption,
      {
        ...(jobScreeningQuestionTypeId && { jobScreeningQuestionTypeId }),
        jobScreeningQuestionOptionId,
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
        'This option is already added to the screening question type',
      );
    }
  }
}
