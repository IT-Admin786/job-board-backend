import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionCustomOptionDto,
  UpdateJobScreeningQuestionCustomOptionDto,
} from '@/job/job-screening-question-custom-options/dto';
import { JobScreeningQuestionCustomOptionsService } from '@/job/job-screening-question-custom-options/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-question-custom-options')
@ApiTags('Job Screening Question Custom Options Admin')
export class JobScreeningQuestionCustomOptionsAdminController {
  constructor(
    private readonly jobScreeningQuestionCustomOptionsService: JobScreeningQuestionCustomOptionsService,
  ) {}

  @Post()
  create(
    @Body()
    createJobScreeningQuestionCustomOptionDto: CreateJobScreeningQuestionCustomOptionDto,
  ) {
    return this.jobScreeningQuestionCustomOptionsService.create(
      createJobScreeningQuestionCustomOptionDto,
    );
  }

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

  @Patch(':jobScreeningQuestionCustomOptionId')
  update(
    @UuidParam('jobScreeningQuestionCustomOptionId')
    jobScreeningQuestionCustomOptionId: string,
    @Body()
    updateJobScreeningQuestionCustomOptionDto: UpdateJobScreeningQuestionCustomOptionDto,
  ) {
    return this.jobScreeningQuestionCustomOptionsService.update(
      jobScreeningQuestionCustomOptionId,
      updateJobScreeningQuestionCustomOptionDto,
    );
  }

  @Delete(':jobScreeningQuestionCustomOptionId')
  remove(
    @UuidParam('jobScreeningQuestionCustomOptionId')
    jobScreeningQuestionCustomOptionId: string,
  ) {
    return this.jobScreeningQuestionCustomOptionsService.remove(
      jobScreeningQuestionCustomOptionId,
    );
  }
}
