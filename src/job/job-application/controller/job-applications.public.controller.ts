import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobApplicationDto,
  ResumeUploadResponseDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import { toResumeUploadResponseDto } from '@/job/job-application/utils';
import { CANDIDATE_FILE_OPTIONS } from '@/shared/constants';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadedFileField,
  UploadFile,
  UploadFileFields,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

// Guest applications: create and resume autofill only. Updating an
// application requires login - see JobApplicationsCandidateController.
@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(
    private readonly resumeService: ResumeService,
    private readonly jobApplicationService: JobApplicationsService,
  ) {}

  @Post()
  @ApiSuccessResponseNoData('Job Application Saved Successfully')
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
  ): Promise<ApiResponseDto<JobApplicationEntity>> {
    const application = await this.jobApplicationService.saveJobApplication(
      dto,
      resume,
      coverLetter,
      null,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: application,
    };
  }

  @Post('resume')
  @ApiOperation({
    summary: 'Upload a resume and parse it via a self-hosted Affinda parser',
    description: `Accepts only a resume file (field name "resume") and a jobId. jobId must reference an existing job. The resume is stored, sent to the self-hosted Affinda Resume Parser, and normalized — all candidate fields (name, email, phone, LinkedIn, skills, experience, education, etc.) are persisted from that parsed result, never from the request. The uploaded file is always kept, even if parsing fails — check resume.status in the response ("parsed" vs "parse_failed").`,
  })
  @ApiSuccessResponse(ResumeUploadResponseDto, 'Resume uploaded successfully')
  @UploadFile('resume', { bodyDto: UploadResumeDto })
  async uploadResume(
    @Body() dto: UploadResumeDto,
    @UploadedFile(CANDIDATE_FILE_OPTIONS) resume: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const result = await this.resumeService.uploadAndParse(dto.jobId, resume);

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeUploadResponseDto(result),
    };
  }
}
