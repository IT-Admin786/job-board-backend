import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionOptionDto,
  UpdateJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-question-options')
@ApiTags('Job Screening Question Options Admin')
export class JobScreeningQuestionOptionsAdminController {
  constructor(
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
  ) {}

  @Post()
  create(
    @Body()
    createJobScreeningQuestionOptionDto: CreateJobScreeningQuestionOptionDto,
  ) {
    return this.jobScreeningQuestionOptionsService.create(
      createJobScreeningQuestionOptionDto,
    );
  }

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

  @Patch(':jobScreeningQuestionOptionId')
  update(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
    @Body()
    updateJobScreeningQuestionOptionDto: UpdateJobScreeningQuestionOptionDto,
  ) {
    return this.jobScreeningQuestionOptionsService.update(
      jobScreeningQuestionOptionId,
      updateJobScreeningQuestionOptionDto,
    );
  }

  @Delete(':jobScreeningQuestionOptionId')
  remove(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ) {
    return this.jobScreeningQuestionOptionsService.remove(
      jobScreeningQuestionOptionId,
    );
  }
}
