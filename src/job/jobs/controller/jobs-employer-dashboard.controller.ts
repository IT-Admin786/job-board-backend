import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import { EmployerDashboardSummaryResponseDto } from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { EmployerDashboardSummary } from '@/job/jobs/types';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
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
}
