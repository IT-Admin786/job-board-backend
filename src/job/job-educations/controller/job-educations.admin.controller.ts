import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobEducationDto,
  UpdateJobEducationDto,
} from '@/job/job-educations/dto';
import { JobEducationsService } from '@/job/job-educations/service';
import { UuidParam } from '@/shared/decorators';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-educations')
@ApiTags('Job Educations Admin')
@StaffAuth()
export class JobEducationsAdminController {
  constructor(private readonly jobEducationsService: JobEducationsService) {}

  @Post()
  create(@Body() createJobEducationDto: CreateJobEducationDto) {
    return this.jobEducationsService.create(createJobEducationDto);
  }

  @Get()
  findAll() {
    return this.jobEducationsService.findAll();
  }

  @Get(':jobEducationId')
  findOne(@UuidParam('jobEducationId') jobEducationId: string) {
    return this.jobEducationsService.findOne(jobEducationId);
  }

  @Patch(':jobEducationId')
  update(
    @UuidParam('jobEducationId') jobEducationId: string,
    @Body() updateJobEducationDto: UpdateJobEducationDto,
  ) {
    return this.jobEducationsService.update(
      jobEducationId,
      updateJobEducationDto,
    );
  }

  @Delete(':jobEducationId')
  remove(@UuidParam('jobEducationId') jobEducationId: string) {
    return this.jobEducationsService.remove(jobEducationId);
  }
}
