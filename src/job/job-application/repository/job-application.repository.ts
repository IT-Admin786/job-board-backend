import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationStatusEnum } from '@/job/types';

@Injectable()
export class JobApplicationsRepository {
  constructor(
    @InjectRepository(JobApplicationEntity, 'postgres')
    private readonly repository: Repository<JobApplicationEntity>,
  ) {}

  async countApplicants(jobId: string) {
    return this.repository.count({
      where: {
        jobId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
    });
  }
}
