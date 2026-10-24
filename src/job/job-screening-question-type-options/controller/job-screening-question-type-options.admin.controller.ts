import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionTypeOptionDto,
  UpdateJobScreeningQuestionTypeOptionDto,
} from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-question-type-options')
@ApiTags('Job Screening Question Type Options Admin')
export class JobScreeningQuestionTypeOptionsAdminController {
  constructor(
    private readonly jobScreeningQuestionTypeOptionsService: JobScreeningQuestionTypeOptionsService,
  ) {}

  @Post()
  create(
    @Body()
    createJobScreeningQuestionTypeOptionDto: CreateJobScreeningQuestionTypeOptionDto,
  ) {
    return this.jobScreeningQuestionTypeOptionsService.create(
      createJobScreeningQuestionTypeOptionDto,
    );
  }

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

  @Patch(':jobScreeningQuestionTypeOptionId')
  update(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
    @Body()
    updateJobScreeningQuestionTypeOptionDto: UpdateJobScreeningQuestionTypeOptionDto,
  ) {
    return this.jobScreeningQuestionTypeOptionsService.update(
      jobScreeningQuestionTypeOptionId,
      updateJobScreeningQuestionTypeOptionDto,
    );
  }

  @Delete(':jobScreeningQuestionTypeOptionId')
  remove(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ) {
    return this.jobScreeningQuestionTypeOptionsService.remove(
      jobScreeningQuestionTypeOptionId,
    );
  }
}
