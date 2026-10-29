import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindRecentApplicantsDto,
  RecentApplicantResponseDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationsService } from '@/job/job-application/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer/jobs/applicants')
@ApiTags('Jobs Employer Dashboard')
@EmployerAuth()
export class JobApplicationsEmployerController {
  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
  ) {}

  @Get('recent')
  @ApiOperation({
    summary: "Get recent applicants for the logged in employer's jobs",
  })
  @ApiPaginationResponse(
    RecentApplicantResponseDto,
    'Recent applicants fetched successfully',
  )
  async findRecent(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindRecentApplicantsDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationEntity>> {
    const { data, total } =
      await this.jobApplicationsService.findRecentApplicants(
        currentEmployer,
        dto,
      );

    return {
      success: true,
      message: 'Recent applicants fetched successfully',
      data,
      total,
    };
  }
}
