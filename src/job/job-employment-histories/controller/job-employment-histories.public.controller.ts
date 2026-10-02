import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobEmploymentHistoriesService } from '@/job/job-employment-histories/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-employment-histories')
@ApiTags('Job Employment Histories Public')
export class JobEmploymentHistoriesPublicController {
  constructor(
    private readonly jobEmploymentHistoriesService: JobEmploymentHistoriesService,
  ) {}

  @Get()
  findAll() {
    return this.jobEmploymentHistoriesService.findAll();
  }

  @Get(':jobEmploymentHistoryId')
  findOne(@UuidParam('jobEmploymentHistoryId') jobEmploymentHistoryId: string) {
    return this.jobEmploymentHistoriesService.findOne(jobEmploymentHistoryId);
  }
}
