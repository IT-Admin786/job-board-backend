import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobCategoriesService } from '@/job/job-categories/service';
import {
  CreateJobProfileDto,
  FindJobProfileDto,
  UpdateJobProfileDto,
} from '@/job/job-profiles/dto';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfileFindOne } from '@/job/job-profiles/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobProfilesService {
  constructor(
    private readonly jobProfileRepository: JobProfileRepository,
    private readonly jobCategoriesService: JobCategoriesService,
  ) {}

  async findAll(dto: FindJobProfileDto) {
    const [jobProfiles, total] = await this.jobProfileRepository.findAll(dto);

    return { data: jobProfiles, total };
  }

  async findById(jobProfileId: string) {
    const jobProfile = await this.jobProfileRepository.findById(jobProfileId);

    if (!jobProfile) {
      throw new NotFoundException('Job-profile not found');
    }

    return jobProfile;
  }

  async create(dto: CreateJobProfileDto) {
    await this.checkExistingJobProfile({ name: dto.name });
    const category = await this.findJobCategory(dto.jobCategoryId);

    const { deactivated, ...rest } = dto;

    return await this.jobProfileRepository.create({
      ...rest,
      category,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(jobProfileId: string, dto: UpdateJobProfileDto) {
    const jobProfile = await this.findById(jobProfileId);

    if (dto.name) {
      await this.checkExistingJobProfile({ name: dto.name }, jobProfileId);
    }

    if (dto.jobCategoryId) {
      jobProfile.category = await this.findJobCategory(dto.jobCategoryId);
    }

    const { deactivated, ...rest } = dto;

    return this.jobProfileRepository.update(jobProfile, {
      ...rest,
      ...(deactivated !== undefined && {
        deactivatedAt: deactivated ? new Date() : null,
      }),
    });
  }

  async activate(jobProfileId: string) {
    const jobProfile = await this.findById(jobProfileId);
    return this.jobProfileRepository.activate(jobProfile);
  }

  async deactivate(jobProfileId: string) {
    const jobProfile = await this.findById(jobProfileId);
    return this.jobProfileRepository.deactivate(jobProfile);
  }

  async delete(jobProfileId: string) {
    const jobProfile = await this.findById(jobProfileId);
    return this.jobProfileRepository.delete(jobProfile);
  }

  async restore(jobProfileId: string) {
    const jobProfile = await this.jobProfileRepository.findById(
      jobProfileId,
      true,
    );

    if (!jobProfile) {
      throw new NotFoundException('Job-profile not found');
    }

    return this.jobProfileRepository.restore(jobProfile);
  }

  // ====== Helper functions ======

  async findJobCategory(jobCategoryId: string) {
    return handleForeignKeyNotFound(
      () => this.jobCategoriesService.findById(jobCategoryId),
      'Job Category not found',
    );
  }

  async checkExistingJobProfile(dto: JobProfileFindOne, ignoreId?: string) {
    const existingJobProfile = await this.jobProfileRepository.findOne(
      dto,
      ignoreId,
    );

    if (existingJobProfile !== null) {
      throw new ConflictException(`Job-profile with same name already exists`);
    }
  }
}
