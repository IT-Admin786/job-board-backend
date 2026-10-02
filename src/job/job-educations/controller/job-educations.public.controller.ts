import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobEducationsService } from '@/job/job-educations/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-educations')
@ApiTags('Job Educations Public')
export class JobEducationsPublicController {
  constructor(private readonly jobEducationsService: JobEducationsService) {}

  @Get()
  findAll() {
    return this.jobEducationsService.findAll();
  }

  @Get(':jobEducationId')
  findOne(@UuidParam('jobEducationId') jobEducationId: string) {
    return this.jobEducationsService.findOne(jobEducationId);
  }
}
