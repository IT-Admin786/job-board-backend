import {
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

@Injectable()
export class JobScreeningQuestionOptionsService {
  constructor(
    private readonly jobScreeningQuestionOptionRepository: JobScreeningQuestionOptionRepository,
  ) {}

  async findAll(dto: FindJobScreeningQuestionOptionDto) {
    const [jobScreeningQuestionOptions, total] =
      await this.jobScreeningQuestionOptionRepository.findAll(dto);

    return { data: jobScreeningQuestionOptions, total };
  }

  async findById(jobScreeningQuestionOptionId: string) {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findById(
        jobScreeningQuestionOptionId,
      );

    if (!jobScreeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    return jobScreeningQuestionOption;
  }

  async findByValue(value: string) {
    return this.jobScreeningQuestionOptionRepository.findOne({ value });
  }

  async create(dto: CreateJobScreeningQuestionOptionDto) {
    await this.checkExistingJobScreeningQuestionOption({ value: dto.value });

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionOptionRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    jobScreeningQuestionOptionId: string,
    dto: UpdateJobScreeningQuestionOptionDto,
  ) {
    const jobScreeningQuestionOption = await this.findById(
      jobScreeningQuestionOptionId,
    );

    if (dto.value) {
      await this.checkExistingJobScreeningQuestionOption(
        { value: dto.value },
        jobScreeningQuestionOptionId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionOptionRepository.update(
      jobScreeningQuestionOption,
      {
        ...data,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
    );
  }

  async activate(jobScreeningQuestionOptionId: string) {
    const jobScreeningQuestionOption = await this.findById(
      jobScreeningQuestionOptionId,
    );
    return this.jobScreeningQuestionOptionRepository.activate(
      jobScreeningQuestionOption,
    );
  }

  async deactivate(jobScreeningQuestionOptionId: string) {
    const jobScreeningQuestionOption = await this.findById(
      jobScreeningQuestionOptionId,
    );
    return this.jobScreeningQuestionOptionRepository.deactivate(
      jobScreeningQuestionOption,
    );
  }

  async delete(jobScreeningQuestionOptionId: string) {
    await this.findById(jobScreeningQuestionOptionId);
    return this.jobScreeningQuestionOptionRepository.delete(
      jobScreeningQuestionOptionId,
    );
  }

  async restore(jobScreeningQuestionOptionId: string) {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findById(
        jobScreeningQuestionOptionId,
        true,
      );

    if (!jobScreeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    return this.jobScreeningQuestionOptionRepository.restore(
      jobScreeningQuestionOptionId,
    );
  }

  // ====== Helper functions ======

  async checkExistingJobScreeningQuestionOption(
    dto: JobScreeningQuestionOptionFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionRepository.findOne(dto, ignoreId);

    if (existingJobScreeningQuestionOption !== null) {
      throw new ConflictException(
        'A screening question option with this value already exists',
      );
    }
  }
}
