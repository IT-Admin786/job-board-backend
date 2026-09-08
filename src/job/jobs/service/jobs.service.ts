import { Injectable, NotFoundException } from '@nestjs/common';

import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  CreateJobDto,
  FindJobDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobRepository } from '@/job/jobs/repository';
import { JobDetail } from '@/job/jobs/types';
import { AddressesService } from '@/school/addresses/service';
import { SchoolsService } from '@/school/schools/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobsService {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly addressService: AddressesService,
    private readonly contactService: ContactsService,
    private readonly schoolService: SchoolsService,
    private readonly staffService: StaffsService,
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
      this.jobApplicationRepository.countApplicants(job.jobId),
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

  async update(jobId: string, dto: UpdateJobDto) {
    const job = await this.findById(jobId);

    await handleForeignKeyNotFound(
      async () =>
        dto?.addressId && (await this.addressService.findById(dto.addressId)),
      'Address not found',
    );

    await handleForeignKeyNotFound(
      async () =>
        dto.managerId && (await this.contactService.findOneById(dto.managerId)),
      'Manager not found',
    );
    await handleForeignKeyNotFound(
      async () =>
        dto.schoolId && (await this.schoolService.findById(dto.schoolId)),
      'School not found',
    );

    return this.jobRepository.update(job, dto);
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
