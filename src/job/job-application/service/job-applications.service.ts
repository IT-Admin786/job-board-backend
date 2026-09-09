import { Injectable } from '@nestjs/common';

import { JobApplicationRepository } from '@/job/job-application/repository';

@Injectable()
export class JobApplicationsService {
  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
  ) {}

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }
}
