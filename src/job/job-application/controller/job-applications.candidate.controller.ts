import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreateManyJobApplicationQuestionAnswersDto,
  PublicJobApplicationQuestionAnswerResponseDto,
} from '@/job/job-application-question-answers/dto';
import {
  CandidateApplicationDetailsResponseDto,
  CandidateApplicationResponseDto,
  CandidateApplicationStatusCountsResponseDto,
  CreateJobApplicationDto,
  FindCandidateApplicationsDto,
  ResumeUploadResponseDto,
  UpdateJobApplicationDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationsCandidateService,
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import { toResumeUploadResponseDto } from '@/job/job-application/utils';
import { FindSimilarJobsDto, JobResponseDto } from '@/job/jobs/dto';
import { CANDIDATE_FILE_OPTIONS } from '@/shared/constants';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadedFileField,
  UploadFile,
  UploadFileFields,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';

// Applications of the logged-in candidate: linked to their account
// (contactId), may use their profile resume / saved cover letters, and only
// they can update them. Guests use JobApplicationsPublicController.
@Controller('candidate/job-applications')
@ApiTags('Job Applications Candidate')
@ContactAuth()
export class JobApplicationsCandidateController {
  constructor(
    private readonly resumeService: ResumeService,
    private readonly jobApplicationService: JobApplicationsService,
    private readonly jobApplicationsCandidateService: JobApplicationsCandidateService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "List the logged-in candidate's applications, newest first",
    description:
      'Drafts are left out. search matches the job title or school name.',
  })
  @ApiPaginationResponse(
    CandidateApplicationResponseDto,
    'Job applications fetched successfully',
  )
  async findAll(
    @Query() dto: FindCandidateApplicationsDto,
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiPaginationResponseDto<CandidateApplicationResponseDto>> {
    const { data, total } =
      await this.jobApplicationService.findCandidateApplications(
        candidate,
        dto,
      );

    return {
      success: true,
      message: 'Job applications fetched successfully',
      data,
      total,
    };
  }

  @Get('status-counts')
  @ApiOperation({
    summary:
      "Count the logged-in candidate's applications per status, for the listing tabs",
  })
  @ApiSuccessResponse(
    CandidateApplicationStatusCountsResponseDto,
    'Job application counts fetched successfully',
  )
  async countByStatus(
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiResponseDto<CandidateApplicationStatusCountsResponseDto>> {
    const counts =
      await this.jobApplicationService.countCandidateApplicationsByStatus(
        candidate,
      );

    return {
      success: true,
      message: 'Job application counts fetched successfully',
      data: counts,
    };
  }

  @Get(':jobApplicationId')
  @ApiOperation({
    summary: "Find one of the logged-in candidate's applications",
    description:
      "Everything the application detail page shows: the job with its school and address, the submitted details, resume and cover letter, the answered screening questions and the timeline. Drafts and other candidates' applications are not found.",
  })
  @ApiSuccessResponse(
    CandidateApplicationDetailsResponseDto,
    'Job application fetched successfully',
  )
  async findOne(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiResponseDto<CandidateApplicationDetailsResponseDto>> {
    const jobApplication =
      await this.jobApplicationService.findCandidateApplicationDetails(
        candidate,
        jobApplicationId,
      );

    return {
      success: true,
      message: 'Job application fetched successfully',
      data: jobApplication,
    };
  }

  @Get(':jobApplicationId/similar-jobs')
  @ApiOperation({
    summary: 'Find open jobs similar to the job of a candidate application',
    description:
      'Same category, within 25 miles, nearest first. Works when the applied job is closed.',
  })
  @ApiPaginationResponse(JobResponseDto, 'Similar jobs fetched successfully')
  async findSimilarJobs(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Query() dto: FindSimilarJobsDto,
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiPaginationResponseDto<JobResponseDto>> {
    const { data, total } =
      await this.jobApplicationService.findCandidateSimilarJobs(
        candidate,
        jobApplicationId,
        dto,
      );

    return {
      success: true,
      message: 'Similar jobs fetched successfully',
      data,
      total,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Apply as the logged-in candidate',
    description:
      'Upload a resume, or send useProfileResume=true / coverLetterDocumentId to use saved profile documents.',
  })
  @ApiSuccessResponseNoData('Job Application Saved Successfully')
  @UploadFileFields(['resume', 'coverLetter'], {
    bodyDto: CreateJobApplicationDto,
  })
  async saveJobApplication(
    @Body() dto: CreateJobApplicationDto,
    @CurrentContact() contact: ContactEntity,
    @UploadedFileField('resume', {
      ...CANDIDATE_FILE_OPTIONS,
      fileIsRequired: false,
    })
    resume?: Express.Multer.File,
    @UploadedFileField('coverLetter', {
      ...CANDIDATE_FILE_OPTIONS,
      fileIsRequired: false,
    })
    coverLetter?: Express.Multer.File,
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const application = await this.jobApplicationService.saveJobApplication(
      dto,
      resume,
      coverLetter,
      contact,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: application,
    };
  }

  @Put(':jobApplicationId')
  @ApiOperation({ summary: 'Update one of my applications' })
  @ApiForbiddenResponse({
    description: 'The application does not belong to the logged-in candidate',
  })
  @ApiSuccessResponseNoData('Job Application Updated Successfully')
  @UploadFileFields(['resume', 'coverLetter'], {
    bodyDto: UpdateJobApplicationDto,
  })
  async updateJobApplication(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: UpdateJobApplicationDto,
    @CurrentContact() contact: ContactEntity,
    @UploadedFileField('resume', {
      ...CANDIDATE_FILE_OPTIONS,
      fileIsRequired: false,
    })
    resume?: Express.Multer.File,
    @UploadedFileField('coverLetter', {
      ...CANDIDATE_FILE_OPTIONS,
      fileIsRequired: false,
    })
    coverLetter?: Express.Multer.File,
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const application = await this.jobApplicationService.updateJobApplication(
      jobApplicationId,
      dto,
      resume,
      coverLetter,
      contact,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: application,
    };
  }

  @Post(':jobApplicationId/submit')
  @ApiOperation({
    summary: 'Submit one of my draft applications',
    description:
      'Marks the draft as applied, e.g. one started as a guest. A job with screening questions is submitted by saving the answers instead.',
  })
  @ApiBadRequestResponse({
    description:
      'The application is missing required fields or a resume, its job has screening questions, or the job is not accepting applications',
  })
  @ApiForbiddenResponse({
    description: 'The application does not belong to the logged-in candidate',
  })
  @ApiConflictResponse({ description: 'The application is already submitted' })
  @ApiSuccessResponse(
    CandidateApplicationDetailsResponseDto,
    'Job application submitted',
  )
  async submitJobApplication(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiResponseDto<CandidateApplicationDetailsResponseDto>> {
    const jobApplication =
      await this.jobApplicationService.submitCandidateApplication(
        candidate,
        jobApplicationId,
      );

    return {
      success: true,
      message: 'Job application submitted',
      data: jobApplication,
    };
  }

  @Post(':jobApplicationId/screening-answers')
  @ApiOperation({
    summary:
      'Answer the screening questions of one of my applications and submit it',
    description:
      'Send one answer per checked option. Send an empty list when every optional question is skipped.',
  })
  @ApiForbiddenResponse({
    description: 'The application does not belong to the logged-in candidate',
  })
  @ApiPaginationResponse(
    PublicJobApplicationQuestionAnswerResponseDto,
    'Screening answers saved',
  )
  async submitScreeningAnswers(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: CreateManyJobApplicationQuestionAnswersDto,
    @CurrentContact() candidate: ContactEntity,
  ): Promise<
    ApiPaginationResponseDto<PublicJobApplicationQuestionAnswerResponseDto>
  > {
    const answers =
      await this.jobApplicationsCandidateService.submitScreeningAnswers(
        candidate,
        jobApplicationId,
        dto,
      );

    // isIdeal is left out so the candidate can't work out the ideal answers.
    const data = answers.map(
      ({
        jobApplicationQuestionAnswerId,
        jobScreeningQuestionId,
        answerLabel,
        answerValue,
      }) => ({
        jobApplicationQuestionAnswerId,
        jobApplicationId,
        jobScreeningQuestionId,
        answerLabel,
        answerValue,
      }),
    );

    return {
      success: true,
      message: 'Screening answers saved',
      data,
      total: data.length,
    };
  }

  @Post('resume')
  @ApiOperation({
    summary: 'Upload and parse a resume as the logged-in candidate',
    description:
      'Like POST /job-applications/resume, but the application is linked to the logged-in candidate (never to a contact matched by the resume email). Send useProfileResume=true instead of a file to parse the active profile resume.',
  })
  @ApiSuccessResponse(ResumeUploadResponseDto, 'Resume uploaded successfully')
  @UploadFile('resume', { bodyDto: UploadResumeDto })
  async uploadResume(
    @Body() dto: UploadResumeDto,
    @CurrentContact() contact: ContactEntity,
    @UploadedFile({ ...CANDIDATE_FILE_OPTIONS, fileIsRequired: false })
    upload?: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const resume = await this.jobApplicationService.resolveResume(
      contact,
      upload,
      dto.useProfileResume,
    );

    if (resume == null) {
      throw new BadRequestException('File is required');
    }

    const result = await this.resumeService.uploadAndParseCandidate(
      dto.jobId,
      resume,
      contact,
    );

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeUploadResponseDto(result),
    };
  }
}
