import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-question-types')
@ApiTags('Job Screening Question Types Public')
export class JobScreeningQuestionTypesPublicController {
  constructor(
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningQuestionTypesService.findAll();
  }

  @Get(':jobScreeningQuestionTypeId')
  findOne(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ) {
    return this.jobScreeningQuestionTypesService.findOne(
      jobScreeningQuestionTypeId,
    );
  }
}
