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
  ApplicantFilterCountsResponseDto,
  ApplicantResponseDto,
  ApplicantScreeningAnswersResponseDto,
  ApplicantWithDocumentsResponseDto,
  FindApplicantDocumentsDto,
  FindApplicantFilterCountsDto,
  FindApplicantLocationsDto,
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
  ApiSuccessPrimitiveArrayResponse,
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

  // Declared before ':jobApplicationId' so 'filter-counts' isn't captured as an id.
  @Get('filter-counts')
  @ApiOperation({
    summary: 'Applicant counts per filter option for the logged in employer',
    description:
      'Accepts the applicants list filters. Each list (stage, isAuthorizedToWork, willingToRelocate, location) counts with every filter applied except its own, so an option\'s count is the number of applicants the list shows once it is selected, e.g. "Yes (10) / No (5)". Drafts are excluded.',
  })
  @ApiSuccessResponse(
    ApplicantFilterCountsResponseDto,
    'Applicant filter counts fetched successfully',
  )
  async countApplicantFilterOptions(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindApplicantFilterCountsDto,
  ): Promise<ApiResponseDto<ApplicantFilterCountsResponseDto>> {
    const data = await this.jobApplicationsService.countApplicantFilterOptions(
      currentEmployer,
      dto,
    );

    return {
      success: true,
      message: 'Applicant filter counts fetched successfully',
      data,
    };
  }

  // Declared before ':jobApplicationId' so 'locations' isn't captured as an id.
  @Get('locations')
  @ApiOperation({
    summary: "Location filter options for the logged in employer's applicants",
    description:
      "Distinct locations of the applicants to the employer's job (jobId), drafts excluded: each applicant's city, else state, else country. De-duplicated ignoring case and sorted alphabetically; applicants without a location are left out. Pass a value as the location filter of the applicants list and applicant details.",
  })
  @ApiSuccessPrimitiveArrayResponse(
    'string',
    'Applicant locations fetched successfully',
    ['Austin', 'Dallas', 'London'],
  )
  async findApplicantLocations(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindApplicantLocationsDto,
  ): Promise<ApiResponseDto<string[]>> {
    const data = await this.jobApplicationsService.findApplicantLocations(
      currentEmployer,
      dto,
    );

    return {
      success: true,
      message: 'Applicant locations fetched successfully',
      data,
    };
  }

  // Declared after 'recent' so that path isn't captured as an id.
  @Get(':jobApplicationId')
  @ApiOperation({
    summary: "Get an applicant's profile details for the logged in employer",
    description:
      'Accepts the applicants list filters and sort; navigation holds the previous and next applicant in that filtered list. location matches city, state or country exactly, ignoring case; options come from GET employer/jobs/applicants/locations.',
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
