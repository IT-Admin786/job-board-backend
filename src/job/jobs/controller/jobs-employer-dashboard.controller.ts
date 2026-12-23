import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreatePublicJobDto,
  EmployerDashboardSummaryResponseDto,
  EmployerRecruitingOverviewResponseDto,
  FindJobPerformanceDto,
  JobEmployerDto,
  JobEmployerResponseDto,
  JobPerformanceResponseDto,
  JobPublicDetailResponseDto,
  UpdatePublicJobDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import {
  EmployerDashboardSummary,
  JobDetail,
  JobPerformance,
} from '@/job/jobs/types';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer/jobs')
@ApiTags('Jobs Employer Dashboard')
@EmployerAuth()
export class JobsEmployerController {
  constructor(private readonly jobsService: JobsService) {}

  @Get('dashboard-summary')
  @ApiOperation({
    summary: "Get the logged in employer's job dashboard summary",
  })
  @ApiSuccessResponse(
    EmployerDashboardSummaryResponseDto,
    'Dashboard summary fetched successfully',
  )
  async getDashboardSummary(
    @CurrentContact() currentEmployer: ContactEntity,
  ): Promise<ApiResponseDto<EmployerDashboardSummary>> {
    const summary =
      await this.jobsService.getEmployerDashboardSummary(currentEmployer);

    return {
      success: true,
      message: 'Dashboard summary fetched successfully',
      data: summary,
    };
  }

  @Get('recruiting-overview')
  @ApiOperation({
    summary:
      "Get the logged in employer's 5 most recent active jobs and recruiting stats",
  })
  @ApiSuccessResponse(
    EmployerRecruitingOverviewResponseDto,
    'Recruiting overview retrieved',
  )
  async getRecruitingOverview(
    @CurrentContact() currentEmployer: ContactEntity,
  ): Promise<ApiResponseDto<EmployerRecruitingOverviewResponseDto>> {
    const overview =
      await this.jobsService.getEmployerRecruitingOverview(currentEmployer);

    return {
      success: true,
      message: 'Recruiting overview retrieved',
      data: overview,
    };
  }

  @Get('performance')
  @ApiOperation({
    summary: "Get the performance of the logged in employer's jobs",
  })
  @ApiPaginationResponse(
    JobPerformanceResponseDto,
    'Job performance fetched successfully',
  )
  async findJobPerformance(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindJobPerformanceDto,
  ): Promise<ApiPaginationResponseDto<JobPerformance>> {
    const { data, total } = await this.jobsService.findEmployerJobPerformance(
      currentEmployer,
      dto,
    );

    return {
      success: true,
      message: 'Job performance fetched successfully',
      data,
      total,
    };
  }

  // Not a bare ':jobId': JobsModule registers before JobApplicationsModule, so
  // it would shadow GET employer/jobs/applicants.
  @Get(':jobId/details')
  @ApiOperation({ summary: 'Get a job of the logged in employer' })
  @ApiSuccessResponse(JobEmployerResponseDto, 'Job fetched successfully')
  async findOne(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobId') jobId: string,
  ): Promise<ApiResponseDto<JobEmployerResponseDto>> {
    const data = await this.jobsService.findOwnEmployerJob(
      currentEmployer,
      jobId,
    );

    return {
      success: true,
      message: 'Job fetched successfully',
      data: data,
    };
  }

  @Get(':jobId/preview')
  @ApiOperation({
    summary:
      'Preview a job of the logged in employer as candidates see it, whatever its status',
  })
  @ApiSuccessResponse(
    JobPublicDetailResponseDto,
    'Job preview fetched successfully',
  )
  async findPreview(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobId') jobId: string,
  ): Promise<ApiResponseDto<JobDetail>> {
    const job = await this.jobsService.findEmployerJobPreview(
      currentEmployer,
      jobId,
    );

    return {
      success: true,
      message: 'Job preview fetched successfully',
      data: job,
    };
  }

  @Post()
  @ApiOperation({
    summary:
      "Post a job for the logged in employer's school, or without a school when IS_SCHOOL_REQUIRED_TO_POST_JOB is off",
  })
  @ApiCreatedSuccessResponse(JobEmployerDto, 'Job posted')
  async create(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: CreatePublicJobDto,
  ): Promise<ApiResponseDto<JobEmployerDto>> {
    const { message, job } = await this.jobsService.createForEmployer(
      currentEmployer,
      dto,
    );

    return {
      success: true,
      message: message,
      data: job,
    };
  }

  @Put(':jobId')
  @ApiOperation({ summary: 'Update a job of the logged in employer' })
  @ApiSuccessResponse(JobEmployerDto, 'Job updated')
  async update(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobId') jobId: string,
    @Body() dto: UpdatePublicJobDto,
  ): Promise<ApiResponseDto<JobEmployerDto>> {
    const job = await this.jobsService.updateForEmployer(
      currentEmployer,
      jobId,
      dto,
    );

    return {
      success: true,
      message: 'Job updated',
      data: job,
    };
  }
}
