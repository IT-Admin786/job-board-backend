import { Injectable } from '@nestjs/common';

import { MetricsResponseDto } from '@/global/dto';
import { JobsService } from '@/job/jobs/service';
import { JobStatusEnum } from '@/job/types';
import { SchoolsService } from '@/school/schools/service';

@Injectable()
export class GlobalService {
  constructor(
    private readonly jobService: JobsService,
    private readonly schoolService: SchoolsService,
  ) {}

  async getMetrics(): Promise<MetricsResponseDto> {
    const openRoles = await this.jobService.count({
      status: JobStatusEnum.OPEN,
    });

    const localEmployers = await this.schoolService.count({});

    // Need to implement the job application first for this
    const candidatesHired = 100;

    return {
      openRoles,
      localEmployers,
      candidatesHired,
    };
  }
}
