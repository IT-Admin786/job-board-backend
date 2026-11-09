import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateJobEmploymentHistoryDto,
  UpdateJobEmploymentHistoryDto,
} from '@/job/job-employment-histories/dto';
import { JobEmploymentHistoriesService } from '@/job/job-employment-histories/service';
import { UuidParam } from '@/shared/decorators';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-employment-histories')
@ApiTags('Job Employment Histories Admin')
@StaffAuth()
export class JobEmploymentHistoriesAdminController {
  constructor(
    private readonly jobEmploymentHistoriesService: JobEmploymentHistoriesService,
  ) {}

  @Post()
  create(@Body() createJobEmploymentHistoryDto: CreateJobEmploymentHistoryDto) {
    return this.jobEmploymentHistoriesService.create(
      createJobEmploymentHistoryDto,
    );
  }

  @Get()
  findAll() {
    return this.jobEmploymentHistoriesService.findAll();
  }

  @Get(':jobEmploymentHistoryId')
  findOne(@UuidParam('jobEmploymentHistoryId') jobEmploymentHistoryId: string) {
    return this.jobEmploymentHistoriesService.findOne(jobEmploymentHistoryId);
  }

  @Patch(':jobEmploymentHistoryId')
  update(
    @UuidParam('jobEmploymentHistoryId') jobEmploymentHistoryId: string,
    @Body() updateJobEmploymentHistoryDto: UpdateJobEmploymentHistoryDto,
  ) {
    return this.jobEmploymentHistoriesService.update(
      jobEmploymentHistoryId,
      updateJobEmploymentHistoryDto,
    );
  }

  @Delete(':jobEmploymentHistoryId')
  remove(@UuidParam('jobEmploymentHistoryId') jobEmploymentHistoryId: string) {
    return this.jobEmploymentHistoriesService.remove(jobEmploymentHistoryId);
  }
}
