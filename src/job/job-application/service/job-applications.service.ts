import { Injectable, NotFoundException } from '@nestjs/common';

import {
  FindJobApplicationDto,
  UpdateJobApplicationStatusDto,
} from '@/job/job-application/dto';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { UpdateCandidateFieldsInput } from '@/job/job-application/types';
import { JobRepository } from '@/job/jobs/repository';
import { JobApplicationStatusEnum } from '@/job/types';

@Injectable()
export class JobApplicationsService {
  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobRepository: JobRepository,
  ) {}

  /**
   * jobId must reference an existing job (404 otherwise). Every candidate
   * field is filled in afterwards from the parsed resume — see
   * ResumeService.uploadAndParse — not supplied at creation.
   */
  async create(jobId: string) {
    await this.findJobById(jobId);

    return this.jobApplicationRepository.create({
      jobId,
      status: JobApplicationStatusEnum.APPLIED,
      appliedAt: new Date(),
    });
  }

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }

  async findAll(dto: FindJobApplicationDto) {
    const [data, total] = await this.jobApplicationRepository.findAll(dto);

    return { data, total };
  }

  async findById(jobApplicationId: string) {
    return this.findOneOrFail(jobApplicationId);
  }

  // Used by ResumeService.applyCandidateFields to persist parsed resume
  // data onto the job application — no read-modify-write needed since it's
  // an unconditional field-level update, unlike updateStatus() above.
  async updateCandidateFields(
    jobApplicationId: string,
    fields: UpdateCandidateFieldsInput,
  ) {
    await this.jobApplicationRepository.updateCandidateFields(
      jobApplicationId,
      fields,
    );
  }

  async updateStatus(
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findOneOrFail(jobApplicationId);

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: jobApplication.reviewedAt ?? new Date(),
    });

    return this.findById(jobApplicationId);
  }

  // ====== Helper functions ======

  private async findOneOrFail(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  // Named findJobById (not findById) since this class already has a
  // findById for JobApplicationEntity above — mirrors JobsService.findById's
  // fetch-or-404 shape, just scoped to this module's own JobRepository
  // instance (see JobApplicationsModule's module-level comment on why it
  // doesn't depend on JobsService instead).
  private async findJobById(jobId: string) {
    const job = await this.jobRepository.findById(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }
}
