import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-questions')
@ApiTags('Job Screening Questions Public')
export class JobScreeningQuestionsPublicController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningQuestionsService.findAll();
  }

  @Get(':jobScreeningQuestionId')
  findOne(@UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string) {
    return this.jobScreeningQuestionsService.findOne(jobScreeningQuestionId);
  }
}
