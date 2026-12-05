import { Injectable } from '@nestjs/common';

import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivityRepository } from '@/job/job-application-activities/repository';
import { RecordJobApplicationActivityInput } from '@/job/job-application-activities/types';

// Callers are responsible for scoping: findAll doesn't check that the job
// application belongs to the caller's school.
@Injectable()
export class JobApplicationActivitiesService {
  constructor(
    private readonly jobApplicationActivityRepository: JobApplicationActivityRepository,
  ) {}

  async record(input: RecordJobApplicationActivityInput) {
    return this.jobApplicationActivityRepository.create({
      ...input,
      status: input.status ?? null,
      performedBy: input.performedBy ?? null,
    });
  }

  async findAll(jobApplicationId: string, dto: FindJobApplicationActivityDto) {
    const [data, total] =
      await this.jobApplicationActivityRepository.findAllByJobApplicationId(
        jobApplicationId,
        dto,
      );

    return { data, total };
  }

  async findCandidateTimeline(jobApplicationId: string) {
    return this.jobApplicationActivityRepository.findCandidateTimeline(
      jobApplicationId,
    );
  }
}
