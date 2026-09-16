import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobProfileDto,
  FindJobProfileDto,
  UpdateJobProfileDto,
} from '@/job/job-profiles/dto';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfileFindOne } from '@/job/job-profiles/types';

@Injectable()
export class JobProfilesService {
  constructor(private readonly jobProfileRepository: JobProfileRepository) {}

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

    const { deactivated, ...rest } = dto;

    return await this.jobProfileRepository.create({
      ...rest,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(jobProfileId: string, dto: UpdateJobProfileDto) {
    const jobProfile = await this.findById(jobProfileId);

    if (dto.name) {
      await this.checkExistingJobProfile({ name: dto.name }, jobProfileId);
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
