import { Injectable, NotFoundException } from '@nestjs/common';

import {
  CreateJobApplicationDto,
  FindJobApplicationDto,
  UpdateJobApplicationDto,
  UpdateJobApplicationStatusDto,
} from '@/job/job-application/dto';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { UpdateCandidateFieldsInput } from '@/job/job-application/types';
import { JobsService } from '@/job/jobs/service';
import { JobApplicationStatusEnum } from '@/job/types';

@Injectable()
export class JobApplicationsService {
  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobsService: JobsService,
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

  async saveJobApplication(
    dto: CreateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    await this.jobsService.findById(dto.jobId);

    return this.jobApplicationRepository.createPublic(dto, resume, coverLetter);
  }

  async updateJobApplication(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    const jobApplication = await this.jobApplicationRepository.updatePublic(
      jobApplicationId,
      dto,
      resume,
      coverLetter,
    );

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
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

  private async findOneOrFail(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  private async findJobById(jobId: string) {
    const job = await this.jobsService.findById(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }
}
