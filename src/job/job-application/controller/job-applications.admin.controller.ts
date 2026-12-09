import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobApplicationDto,
  JobApplicationResponseDto,
  UpdateJobApplicationStatusDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationsService } from '@/job/job-application/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-applications')
@ApiTags('Job Applications Admin')
@StaffAuth()
export class JobApplicationsAdminController {
  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-applications based on filters',
  })
  @ApiPaginationResponse(
    JobApplicationResponseDto,
    'Job-applications fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobApplicationDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationResponseDto>> {
    const { data, total } = await this.jobApplicationsService.findAll(dto);

    return {
      success: true,
      message: 'Job-applications fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobApplicationId')
  @ApiOperation({
    summary: 'Find job-application based on job application id',
  })
  @ApiSuccessResponse(
    JobApplicationResponseDto,
    'Job-application found successfully',
  )
  async findById(
    @UuidParam('jobApplicationId') jobApplicationId: string,
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const jobApplication =
      await this.jobApplicationsService.findById(jobApplicationId);

    return {
      success: true,
      message: 'Job-application found successfully',
      data: jobApplication,
    };
  }

  @Patch(':jobApplicationId/status')
  @ApiOperation({
    summary: 'Update job-application status',
  })
  @ApiSuccessResponse(
    JobApplicationResponseDto,
    'Job-application status updated successfully',
  )
  async updateStatus(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: UpdateJobApplicationStatusDto,
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const jobApplication = await this.jobApplicationsService.updateStatus(
      jobApplicationId,
      dto,
    );

    return {
      success: true,
      message: 'Job-application status updated successfully',
      data: jobApplication,
    };
  }
}
