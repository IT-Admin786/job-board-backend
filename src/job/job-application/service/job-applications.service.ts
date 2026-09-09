import { Injectable } from '@nestjs/common';

import { JobApplicationsRepository } from '@/job/job-application/repository';

@Injectable()
export class JobApplicationsService {
  constructor(
    private readonly jobApplicationRepository: JobApplicationsRepository,
  ) {}

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }
}
