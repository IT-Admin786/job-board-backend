import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobProfilesService } from '@/job/job-profiles/service';
import {
  CreateJobDto,
  FindJobConflictDto,
  FindJobDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobDetail } from '@/job/jobs/types';
import { JobStatusEnum } from '@/job/types';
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
    private readonly jobCategoryService: JobCategoriesService,
    private readonly jobProfileService: JobProfilesService,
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

    const similarJobs = await this.jobRepository.findSimilar(job);

    return { ...job, similarJobs };
  }

  async create(dto: CreateJobDto) {
    await handleForeignKeyNotFound(
      async () => await this.addressService.findById(dto.addressId),
      'Address not found',
    );

    await this.commonJobValidations(dto);

    return await this.jobRepository.create(dto);
  }

  async update(jobId: string, dto: UpdateJobDto): Promise<JobEntity> {
    const job = await this.findById(jobId);

    await this.commonJobValidations(dto, job);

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

  async findConflictingSlug(dto: FindJobConflictDto) {
    let foundJob: JobEntity | null = null;

    if (dto.ignoredJobId) {
      const job = await this.findById(dto.ignoredJobId);
      foundJob = await this.jobRepository.findConflictingSlug(dto.slug, job);
    }

    foundJob = await this.jobRepository.findConflictingSlug(dto.slug);

    const availableSlugs: string[] = [];

    return { foundJob, availableSlugs };
  }

  async commonJobValidations<T extends UpdateJobDto>(dto: T, job?: JobEntity) {
    await handleForeignKeyNotFound(async () => {
      if (dto?.addressId) {
        const address = await this.addressService.findById(dto.addressId);
        if (job) job.address = address;
        return address;
      }
    }, 'Address not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.jobCategoryId) {
        const jobCategory = await this.jobCategoryService.findById(
          dto.jobCategoryId,
        );
        if (job) job.category = jobCategory;
        return jobCategory;
      }
    }, 'Job Category not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.managerId) {
        const manager = await this.contactService.findOneById(dto.managerId);
        if (job) job.manager = manager;
        return manager;
      }
    }, 'Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.staffManagerId) {
        const staffManager = await this.staffService.findOneById(
          dto.staffManagerId,
        );

        if (job) job.staffManager = staffManager;

        return staffManager;
      }
    }, 'Staff Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.jobProfileId) {
        const jobProfile = await this.jobProfileService.findById(
          dto.jobProfileId,
        );
        if (job) job.profile = jobProfile;

        return jobProfile;
      }
    }, 'Job Profile not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.schoolId) {
        const school = await this.schoolService.findById(dto.schoolId);
        if (job) job.school = school;
        return school;
      }
    }, 'School not found');

    if (
      dto.postedOn &&
      dto.expiresAt &&
      new Date(dto.postedOn) > new Date(dto.expiresAt)
    ) {
      throw new BadRequestException(
        'Posted date cannot be after expiration date',
      );
    } else if (
      dto.status &&
      dto.status !== JobStatusEnum.PENDING &&
      !dto.postedOn
    ) {
      throw new BadRequestException(
        'Posted date is required for non-pending jobs',
      );
    } else if (
      job?.status === JobStatusEnum.PENDING &&
      dto.status === JobStatusEnum.PAUSED
    ) {
      throw new BadRequestException(
        'Job cannot be set to paused from pending status',
      );
    }

    if (dto.slug) {
      const foundJob = await this.jobRepository.findConflictingSlug(
        dto.slug,
        job,
      );
      if (foundJob) {
        throw new ConflictException('Slug already exists');
      }
    }
  }
}
