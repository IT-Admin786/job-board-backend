import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-questions')
@ApiTags('Job Screening Questions Admin')
export class JobScreeningQuestionsAdminController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  @Post()
  create(@Body() createJobScreeningQuestionDto: CreateJobScreeningQuestionDto) {
    return this.jobScreeningQuestionsService.create(
      createJobScreeningQuestionDto,
    );
  }

  @Get()
  findAll() {
    return this.jobScreeningQuestionsService.findAll();
  }

  @Get(':jobScreeningQuestionId')
  findOne(@UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string) {
    return this.jobScreeningQuestionsService.findOne(jobScreeningQuestionId);
  }

  @Patch(':jobScreeningQuestionId')
  update(
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
    @Body() updateJobScreeningQuestionDto: UpdateJobScreeningQuestionDto,
  ) {
    return this.jobScreeningQuestionsService.update(
      jobScreeningQuestionId,
      updateJobScreeningQuestionDto,
    );
  }

  @Delete(':jobScreeningQuestionId')
  remove(@UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string) {
    return this.jobScreeningQuestionsService.remove(jobScreeningQuestionId);
  }
}
