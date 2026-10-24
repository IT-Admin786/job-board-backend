import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionTypeDto,
  UpdateJobScreeningQuestionTypeDto,
} from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { UuidParam } from '@/shared/decorators';

@Controller('admin/job-screening-question-types')
@ApiTags('Job Screening Question Types Admin')
export class JobScreeningQuestionTypesAdminController {
  constructor(
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  @Post()
  create(
    @Body()
    createJobScreeningQuestionTypeDto: CreateJobScreeningQuestionTypeDto,
  ) {
    return this.jobScreeningQuestionTypesService.create(
      createJobScreeningQuestionTypeDto,
    );
  }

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

  @Patch(':jobScreeningQuestionTypeId')
  update(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
    @Body()
    updateJobScreeningQuestionTypeDto: UpdateJobScreeningQuestionTypeDto,
  ) {
    return this.jobScreeningQuestionTypesService.update(
      jobScreeningQuestionTypeId,
      updateJobScreeningQuestionTypeDto,
    );
  }

  @Delete(':jobScreeningQuestionTypeId')
  remove(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ) {
    return this.jobScreeningQuestionTypesService.remove(
      jobScreeningQuestionTypeId,
    );
  }
}
