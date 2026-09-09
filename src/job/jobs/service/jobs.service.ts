import { Injectable, NotFoundException } from '@nestjs/common';

import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobCategoriesService } from '@/job/job-categories/service';
import {
  CreateJobDto,
  FindJobDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobDetail } from '@/job/jobs/types';
import { AddressesService } from '@/school/addresses/service';
import { SchoolsService } from '@/school/schools/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobsService {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly addressService: AddressesService,
    private readonly contactService: ContactsService,
    private readonly schoolService: SchoolsService,
    private readonly staffService: StaffsService,
    private readonly jobApplicationService: JobApplicationsService,
    private readonly jobCategoryService: JobCategoriesService,
  ) {}

  async count(dto: FindJobDto) {
    return await this.jobRepository.count(dto);
  }

  async findAll(dto: FindJobDto) {
    const [jobs, total] = await this.jobRepository.findAll(dto);

    return { data: jobs, total };
  }

  async findAllPublic(dto: FindJobPublicDto) {
    const [jobs, total] = await this.jobRepository.findAllPublic(dto);

    return { data: jobs, total };
  }

  async findById(jobId: string) {
    const job = await this.jobRepository.findById(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  async findBySlugPublic(slug: string): Promise<JobDetail> {
    const job = await this.jobRepository.findBySlug(slug);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const [similarJobs, applicantsCount] = await Promise.all([
      this.jobRepository.findSimilar(job),
      this.jobApplicationService.countApplicants(job.jobId),
    ]);

    return { ...job, similarJobs, applicantsCount };
  }

  async create(dto: CreateJobDto) {
    await handleForeignKeyNotFound(
      async () => await this.addressService.findById(dto.addressId),
      'Address not found',
    );

    await handleForeignKeyNotFound(
      async () =>
        dto.managerId && (await this.contactService.findOneById(dto.managerId)),
      'Manager not found',
    );

    await handleForeignKeyNotFound(
      async () => await this.staffService.findOneById(dto.staffManagerId),
      'Staff Manager not found',
    );
    await handleForeignKeyNotFound(
      async () => await this.schoolService.findById(dto.schoolId),
      'School not found',
    );

    return await this.jobRepository.create(dto);
  }

  async update(jobId: string, dto: UpdateJobDto): Promise<JobEntity> {
    const job = await this.findById(jobId);

    await handleForeignKeyNotFound(async () => {
      if (dto?.addressId) {
        const address = await this.addressService.findById(dto.addressId);
        job.address = address;
        return address;
      }
    }, 'Address not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.jobCategoryId) {
        const jobCategory = await this.jobCategoryService.findById(
          dto.jobCategoryId,
        );
        job.category = jobCategory;
        return jobCategory;
      }
    }, 'Job Category not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.managerId) {
        const manager = await this.contactService.findOneById(dto.managerId);
        job.manager = manager;
        return manager;
      }
    }, 'Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.staffManagerId) {
        const staffManager = await this.staffService.findOneById(
          dto.staffManagerId,
        );

        job.staffManager = staffManager;

        return staffManager;
      }
    }, 'Staff Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.schoolId) {
        const school = await this.schoolService.findById(dto.schoolId);
        job.school = school;
        return school;
      }
    }, 'School not found');

    return await this.jobRepository.update(job, dto);
  }

  async delete(jobId: string) {
    const job = await this.findById(jobId);
    return this.jobRepository.delete(job);
  }

  async restore(jobId: string) {
    const job = await this.jobRepository.findById(jobId, true);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return this.jobRepository.restore(job);
  }
}
