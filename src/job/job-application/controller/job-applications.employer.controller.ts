import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindJobApplicationActivityDto,
  JobApplicationActivityResponseDto,
} from '@/job/job-application-activities/dto';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import {
  ApplicantDetailsResponseDto,
  ApplicantResponseDto,
  ApplicantScreeningAnswersResponseDto,
  ApplicantWithDocumentsResponseDto,
  FindApplicantDocumentsDto,
  FindApplicantNavigationDto,
  FindApplicantsDto,
  FindRecentApplicantsDto,
  JobApplicationResponseDto,
  RecentApplicantResponseDto,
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

  @Get()
  @ApiOperation({
    summary: "List applicants for the logged in employer's jobs",
  })
  @ApiPaginationResponse(
    ApplicantResponseDto,
    'Applicants fetched successfully',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindApplicantsDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationEntity>> {
    const { data, total } = await this.jobApplicationsService.findApplicants(
      currentEmployer,
      dto,
    );

    return {
      success: true,
      message: 'Applicants fetched successfully',
      data,
      total,
    };
  }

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

  // Declared before ':jobApplicationId' so 'documents' isn't captured as an id.
  @Get('documents')
  @ApiOperation({
    summary:
      "List the applicants of the logged in employer's jobs with their resume, cover letter and certifications",
  })
  @ApiPaginationResponse(
    ApplicantWithDocumentsResponseDto,
    'Applicant documents fetched successfully',
  )
  async findAllApplicantDocuments(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindApplicantDocumentsDto,
  ): Promise<ApiPaginationResponseDto<ApplicantWithDocumentsResponseDto>> {
    const { data, total } =
      await this.jobApplicationsService.findApplicantsWithDocuments(
        currentEmployer,
        dto,
      );

    return {
      success: true,
      message: 'Applicant documents fetched successfully',
      data,
      total,
    };
  }

  // Declared after 'recent' so that path isn't captured as an id.
  @Get(':jobApplicationId')
  @ApiOperation({
    summary: "Get an applicant's profile details for the logged in employer",
    description:
      'Accepts the applicants list filters and sort; navigation holds the previous and next applicant in that filtered list.',
  })
  @ApiSuccessResponse(
    ApplicantDetailsResponseDto,
    'Applicant details fetched successfully',
  )
  async findApplicantDetails(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Query() dto: FindApplicantNavigationDto,
  ): Promise<ApiResponseDto<ApplicantDetailsResponseDto>> {
    const data = await this.jobApplicationsService.findApplicantDetails(
      currentEmployer,
      jobApplicationId,
      dto,
    );

    return {
      success: true,
      message: 'Applicant details fetched successfully',
      data,
    };
  }

  @Get(':jobApplicationId/screening-answers')
  @ApiOperation({
    summary:
      "Get the screening questions of an applicant's job with the configured ideal answers",
  })
  @ApiSuccessResponse(
    ApplicantScreeningAnswersResponseDto,
    'Applicant screening answers fetched successfully',
  )
  async findApplicantScreeningAnswers(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
  ): Promise<ApiResponseDto<ApplicantScreeningAnswersResponseDto>> {
    const data =
      await this.jobApplicationsService.findApplicantScreeningAnswers(
        currentEmployer,
        jobApplicationId,
      );

    return {
      success: true,
      message: 'Applicant screening answers fetched successfully',
      data,
    };
  }

  @Get(':jobApplicationId/activities')
  @ApiOperation({
    summary: "Get an applicant's activity history (read-only)",
  })
  @ApiPaginationResponse(
    JobApplicationActivityResponseDto,
    'Applicant activity history fetched successfully',
  )
  async findApplicantActivities(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Query() dto: FindJobApplicationActivityDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationActivityEntity>> {
    const { data, total } =
      await this.jobApplicationsService.findApplicantActivities(
        currentEmployer,
        jobApplicationId,
        dto,
      );

    return {
      success: true,
      message: 'Applicant activity history fetched successfully',
      data,
      total,
    };
  }

  // Same request/response as PATCH admin/job-applications/:id/status.
  @Patch(':jobApplicationId/status')
  @ApiOperation({
    summary: "Update an applicant's status (Move to stage)",
  })
  @ApiSuccessResponse(
    JobApplicationResponseDto,
    'Job-application status updated successfully',
  )
  async updateStatus(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: UpdateJobApplicationStatusDto,
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const jobApplication =
      await this.jobApplicationsService.updateApplicantStatus(
        currentEmployer,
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
