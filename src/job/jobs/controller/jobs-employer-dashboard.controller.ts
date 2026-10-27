import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  EmployerDashboardSummaryResponseDto,
  FindJobPerformanceDto,
  JobPerformanceResponseDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { EmployerDashboardSummary, JobPerformance } from '@/job/jobs/types';
import { ApiPaginationResponse, ApiSuccessResponse } from '@/shared/decorators';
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
}
