import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
import { UuidParam } from '@/shared/decorators';

@Controller('job-screening-ideal-answers')
@ApiTags('Job Screening Ideal Answers Public')
export class JobScreeningIdealAnswersPublicController {
  constructor(
    private readonly jobScreeningIdealAnswersService: JobScreeningIdealAnswersService,
  ) {}

  @Get()
  findAll() {
    return this.jobScreeningIdealAnswersService.findAll();
  }

  @Get(':jobScreeningIdealAnswerId')
  findOne(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ) {
    return this.jobScreeningIdealAnswersService.findOne(
      jobScreeningIdealAnswerId,
    );
  }
}
