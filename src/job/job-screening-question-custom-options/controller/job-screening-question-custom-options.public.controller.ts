import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningQuestionCustomOptionsService } from '@/job/job-screening-question-custom-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-question-custom-options')
@ApiTags('Job Screening Question Custom Options Public')
export class JobScreeningQuestionCustomOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionCustomOptionsService: JobScreeningQuestionCustomOptionsService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningQuestionCustomOptionsService.findAll();
  }

  @Get(':jobScreeningQuestionCustomOptionId')
  findOne(
    @UuidParam('jobScreeningQuestionCustomOptionId')
    jobScreeningQuestionCustomOptionId: string,
  ) {
    return this.jobScreeningQuestionCustomOptionsService.findOne(
      jobScreeningQuestionCustomOptionId,
    );
  }
}
