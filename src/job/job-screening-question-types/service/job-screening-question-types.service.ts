import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningQuestionTypeDto,
  FindJobScreeningQuestionTypeDto,
  UpdateJobScreeningQuestionTypeDto,
} from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionTypeRepository } from '@/job/job-screening-question-types/repository';
import { JobScreeningQuestionTypeFindOne } from '@/job/job-screening-question-types/types';

@Injectable()
export class JobScreeningQuestionTypesService {
  constructor(
    private readonly jobScreeningQuestionTypeRepository: JobScreeningQuestionTypeRepository,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTypeDto) {
    const [jobScreeningQuestionTypes, total] =
      await this.jobScreeningQuestionTypeRepository.findAll(dto);

    return { data: jobScreeningQuestionTypes, total };
  }

  async findById(jobScreeningQuestionTypeId: string) {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypeRepository.findById(
        jobScreeningQuestionTypeId,
      );

    if (!jobScreeningQuestionType) {
      throw new NotFoundException('Screening question type not found');
    }

    return jobScreeningQuestionType;
  }

  async findByIds(jobScreeningQuestionTypeIds: string[]) {
    return this.jobScreeningQuestionTypeRepository.findByIds(
      jobScreeningQuestionTypeIds,
    );
  }

  async create(dto: CreateJobScreeningQuestionTypeDto) {
    await this.checkExistingJobScreeningQuestionType({ label: dto.label });

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionTypeRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    jobScreeningQuestionTypeId: string,
    dto: UpdateJobScreeningQuestionTypeDto,
  ) {
    const jobScreeningQuestionType = await this.findById(
      jobScreeningQuestionTypeId,
    );

    if (dto.label) {
      await this.checkExistingJobScreeningQuestionType(
        { label: dto.label },
        jobScreeningQuestionTypeId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.jobScreeningQuestionTypeRepository.update(
      jobScreeningQuestionType,
      {
        ...data,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
    );
  }

  async activate(jobScreeningQuestionTypeId: string) {
    const jobScreeningQuestionType = await this.findById(
      jobScreeningQuestionTypeId,
    );
    return this.jobScreeningQuestionTypeRepository.activate(
      jobScreeningQuestionType,
    );
  }

  async deactivate(jobScreeningQuestionTypeId: string) {
    const jobScreeningQuestionType = await this.findById(
      jobScreeningQuestionTypeId,
    );
    return this.jobScreeningQuestionTypeRepository.deactivate(
      jobScreeningQuestionType,
    );
  }

  async delete(jobScreeningQuestionTypeId: string) {
    await this.findById(jobScreeningQuestionTypeId);
    return this.jobScreeningQuestionTypeRepository.delete(
      jobScreeningQuestionTypeId,
    );
  }

  async restore(jobScreeningQuestionTypeId: string) {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypeRepository.findById(
        jobScreeningQuestionTypeId,
        true,
      );

    if (!jobScreeningQuestionType) {
      throw new NotFoundException('Screening question type not found');
    }

    return this.jobScreeningQuestionTypeRepository.restore(
      jobScreeningQuestionTypeId,
    );
  }

  // ====== Helper functions ======

  async checkExistingJobScreeningQuestionType(
    dto: JobScreeningQuestionTypeFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionType =
      await this.jobScreeningQuestionTypeRepository.findOne(dto, ignoreId);

    if (existingJobScreeningQuestionType !== null) {
      throw new ConflictException(
        'A screening question type with this label already exists',
      );
    }
  }
}
