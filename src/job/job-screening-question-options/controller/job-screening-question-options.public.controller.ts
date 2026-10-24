import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-question-options')
@ApiTags('Job Screening Question Options Public')
export class JobScreeningQuestionOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningQuestionOptionsService.findAll();
  }

  @Get(':jobScreeningQuestionOptionId')
  findOne(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ) {
    return this.jobScreeningQuestionOptionsService.findOne(
      jobScreeningQuestionOptionId,
    );
  }
}
