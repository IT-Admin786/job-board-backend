import { Injectable, NotFoundException } from '@nestjs/common';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import {
  FindJobApplicationDto,
  JobApplicationResponseDto,
  UpdateJobApplicationStatusDto,
} from '@/job/job-application/dto';
import { JobApplicationRepository } from '@/job/job-application/repository';

@Injectable()
export class JobApplicationsService {
  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
  ) {}

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }

  async findAll(dto: FindJobApplicationDto) {
    const [jobApplications, total] =
      await this.jobApplicationRepository.findAll(dto);

    return {
      data: jobApplications.map((jobApplication) =>
        this.toResponseDto(jobApplication),
      ),
      total,
    };
  }

  async findById(jobApplicationId: string) {
    const jobApplication = await this.findOneOrFail(jobApplicationId);
    return this.toResponseDto(jobApplication);
  }

  async updateStatus(
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findOneOrFail(jobApplicationId);

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: new Date(),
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

  private toResponseDto(
    jobApplication: JobApplicationEntity,
  ): JobApplicationResponseDto {
    return {
      jobApplicationId: jobApplication.jobApplicationId,
      jobId: jobApplication.jobId,
      contactId: jobApplication.contactId,
      firstName: jobApplication.firstName,
      middleName: jobApplication.middleName,
      lastName: jobApplication.lastName,
      primaryMobileCountryCode: jobApplication.primaryMobileCountryCode,
      primaryMobile: jobApplication.primaryMobile,
      coverLetter: jobApplication.coverLetter,
      status: jobApplication.status,
      appliedAt: jobApplication.appliedAt,
      reviewedAt: jobApplication.reviewedAt,
      remark: jobApplication.remark,
      createdAt: jobApplication.createdAt,
      updatedAt: jobApplication.updatedAt,
    } as JobApplicationResponseDto;
  }
}
