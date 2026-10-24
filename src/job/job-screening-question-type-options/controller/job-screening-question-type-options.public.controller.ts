import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-question-type-options')
@ApiTags('Job Screening Question Type Options Public')
export class JobScreeningQuestionTypeOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionTypeOptionsService: JobScreeningQuestionTypeOptionsService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningQuestionTypeOptionsService.findAll();
  }

  @Get(':jobScreeningQuestionTypeOptionId')
  findOne(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ) {
    return this.jobScreeningQuestionTypeOptionsService.findOne(
      jobScreeningQuestionTypeOptionId,
    );
  }
}
