import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobApplicationDto,
  JobApplicationResponseDto,
  ResumeUploadResponseDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import {
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import {
  toJobApplicationResponseDto,
  toResumeUploadResponseDto,
} from '@/job/job-application/utils';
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
    @UploadedFileField('resume') resume: Express.Multer.File,
    @UploadedFileField('coverLetter', { fileIsRequired: false })
    coverLetter?: Express.Multer.File,
  ): Promise<ApiResponseDto<JobApplicationResponseDto>> {
    const application = await this.jobApplicationService.saveJobApplication(
      dto,
      resume,
      coverLetter,
      null,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: toJobApplicationResponseDto(application),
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
    @UploadedFile() resume: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const result = await this.resumeService.uploadAndParse(dto.jobId, resume);

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeUploadResponseDto(result),
    };
  }
}
