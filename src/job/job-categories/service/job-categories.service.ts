import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobCategoryDto,
  FindJobCategoryDto,
  UpdateJobCategoryDto,
} from '@/job/job-categories/dto';
import { JobCategoryRepository } from '@/job/job-categories/repository';
import { JobCategoryFindOne } from '@/job/job-categories/types';

@Injectable()
export class JobCategoriesService {
  constructor(private readonly jobCategoryRepository: JobCategoryRepository) {}

  async findAll(dto: FindJobCategoryDto) {
    const [jobCategories, total] =
      await this.jobCategoryRepository.findAll(dto);

    return { data: jobCategories, total };
  }

  async findById(jobCategoryId: string) {
    const jobCategory =
      await this.jobCategoryRepository.findById(jobCategoryId);

    if (!jobCategory) {
      throw new NotFoundException('Job-category not found');
    }

    return jobCategory;
  }

  async create(dto: CreateJobCategoryDto) {
    await this.checkExistingJobCategory({ name: dto.name });

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return await this.jobCategoryRepository.create({
      ...dto,
      deactivatedAt,
    });
  }

  async update(jobCategoryId: string, dto: UpdateJobCategoryDto) {
    const jobCategory = await this.findById(jobCategoryId);

    if (dto.name) {
      await this.checkExistingJobCategory({ name: dto.name }, jobCategoryId);
    }

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return this.jobCategoryRepository.update(jobCategory, {
      ...dto,
      deactivatedAt,
    });
  }

  async activate(jobCategoryId: string) {
    const jobCategory = await this.findById(jobCategoryId);
    return this.jobCategoryRepository.activate(jobCategory);
  }

  async deactivate(jobCategoryId: string) {
    const jobCategory = await this.findById(jobCategoryId);
    return this.jobCategoryRepository.deactivate(jobCategory);
  }

  async delete(jobCategoryId: string) {
    return this.jobCategoryRepository.delete(jobCategoryId);
  }

  async restore(jobCategoryId: string) {
    const jobCategory = await this.jobCategoryRepository.findById(
      jobCategoryId,
      true,
    );

    if (!jobCategory) {
      throw new NotFoundException('Job-category not found');
    }

    return this.jobCategoryRepository.restore(jobCategoryId);
  }

  // ====== Helper functions ======

  async checkExistingJobCategory(dto: JobCategoryFindOne, ignoreId?: string) {
    const existingDistrict = await this.jobCategoryRepository.findOne(
      dto,
      ignoreId,
    );

    if (existingDistrict !== null) {
      throw new ConflictException(`Job-category with same name already exists`);
    }
  }
}
