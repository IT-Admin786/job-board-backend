import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningIdealAnswerDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';
import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-ideal-answers')
@ApiTags('Job Screening Ideal Answers Admin')
export class JobScreeningIdealAnswersAdminController {
  constructor(
    private readonly jobScreeningIdealAnswersService: JobScreeningIdealAnswersService,
  ) {}

  @Post()
  create(
    @Body() createJobScreeningIdealAnswerDto: CreateJobScreeningIdealAnswerDto,
  ) {
    return this.jobScreeningIdealAnswersService.create(
      createJobScreeningIdealAnswerDto,
    );
  }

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

  @Patch(':jobScreeningIdealAnswerId')
  update(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
    @Body() updateJobScreeningIdealAnswerDto: UpdateJobScreeningIdealAnswerDto,
  ) {
    return this.jobScreeningIdealAnswersService.update(
      jobScreeningIdealAnswerId,
      updateJobScreeningIdealAnswerDto,
    );
  }

  @Delete(':jobScreeningIdealAnswerId')
  remove(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ) {
    return this.jobScreeningIdealAnswersService.remove(
      jobScreeningIdealAnswerId,
    );
  }
}
