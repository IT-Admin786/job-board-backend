import { Body, Controller, Post, Put } from '@nestjs/common';
import { ApiConflictResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobApplicationDto,
  JobApplicationPublicResponse,
  JobApplicationPublicSaveResponse,
  ResumeUploadPublicResponseDto,
  UpdatePublicJobApplicationDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import {
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import { CANDIDATE_FILE_OPTIONS } from '@/shared/constants';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  UploadedFile,
  UploadedFileField,
  UploadFile,
  UploadFileFields,
  UuidParam,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

// Guest applications: create, edit a draft and resume autofill. Logged-in
// candidates use JobApplicationsCandidateController.
@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(
    private readonly resumeService: ResumeService,
    private readonly jobApplicationService: JobApplicationsService,
  ) {}

  @Post()
  @ApiConflictResponse({
    description:
      'Another application for the job has the same email or mobile, or the email belongs to an account with a verified email, whose owner has to log in to apply',
  })
  @ApiCreatedSuccessResponse(
    JobApplicationPublicSaveResponse,
    'Job application saved successfully',
  )
  @UploadFileFields(['resume', 'coverLetter'], {
    bodyDto: CreateJobApplicationDto,
  })
  async saveJobApplication(
    @Body() dto: CreateJobApplicationDto,
    @UploadedFileField('resume', CANDIDATE_FILE_OPTIONS)
    resume: Express.Multer.File,
    @UploadedFileField('coverLetter', {
      ...CANDIDATE_FILE_OPTIONS,
      fileIsRequired: false,
    })
    coverLetter?: Express.Multer.File,
  ): Promise<ApiResponseDto<JobApplicationPublicSaveResponse>> {
    const data = await this.jobApplicationService.saveJobApplicationPublic(
      dto,
      resume,
      coverLetter,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: data,
    };
  }

  @Put(':jobApplicationId')
  @ApiOperation({
    summary: 'Edit a draft application as a guest',
    description:
      'Takes only the fields of the web portal apply form, plus optional resume and coverLetter files that replace the current ones. The application stays a draft: the candidate submits it after logging in, through POST /candidate/job-applications/:jobApplicationId/submit.',
  })
  @ApiConflictResponse({
    description:
      'The application is already submitted, another one for the job has the same email or mobile, or the email belongs to an account with a verified email, whose owner has to log in to apply',
  })
  @ApiSuccessResponse(JobApplicationPublicResponse, 'Job application updated')
  @UploadFileFields(['resume', 'coverLetter'], {
    bodyDto: UpdatePublicJobApplicationDto,
  })
  async updateJobApplication(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: UpdatePublicJobApplicationDto,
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
  ): Promise<ApiResponseDto<JobApplicationPublicResponse>> {
    const application =
      await this.jobApplicationService.updatePublicJobApplication(
        jobApplicationId,
        dto,
        resume,
        coverLetter,
      );

    return {
      success: true,
      message: 'Job application updated',
      data: application,
    };
  }

  @Post('resume')
  @ApiOperation({
    summary: 'Upload a resume and parse it via a self-hosted Affinda parser',
    description: `Accepts only a resume file (field name "resume") and a jobId. jobId must reference an existing job. The resume is stored, sent to the self-hosted Affinda Resume Parser, and normalized — all candidate fields (name, email, phone, LinkedIn, skills, experience, education, etc.) are persisted from that parsed result, never from the request. The uploaded file is always kept, even if parsing fails — check resume.status in the response ("parsed" vs "parse_failed").`,
  })
  @ApiConflictResponse({
    description:
      'The email parsed from the resume belongs to an account with a verified email, whose owner has to log in to apply. Nothing is saved.',
  })
  @ApiCreatedSuccessResponse(
    ResumeUploadPublicResponseDto,
    'Resume uploaded successfully',
  )
  @UploadFile('resume', { bodyDto: UploadResumeDto })
  async uploadResume(
    @Body() dto: UploadResumeDto,
    @UploadedFile(CANDIDATE_FILE_OPTIONS) resume: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeUploadPublicResponseDto>> {
    const data = await this.resumeService.uploadAndParsePublic(
      dto.jobId,
      resume,
    );

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: data,
    };
  }
}
