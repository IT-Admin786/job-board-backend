import { Body, Controller, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobApplicationDto,
  JobApplicationResponseDto,
  ResumeUploadResponseDto,
  UpdateJobApplicationDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import { toResumeUploadResponseDto } from '@/job/job-application/utils';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadedFileField,
  UploadFile,
  UploadFileFields,
  UuidParam,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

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
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: this.entityToResponse(application),
    };
  }

  @Put(':jobApplicationId')
  @ApiSuccessResponseNoData('Job Application Updated Successfully')
  @UploadFileFields(['resume', 'coverLetter'], {
    bodyDto: UpdateJobApplicationDto,
  })
  async updateJobApplication(
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: UpdateJobApplicationDto,
    @UploadedFileField('resume', { fileIsRequired: false })
    resume: Express.Multer.File,
    @UploadedFileField('coverLetter', { fileIsRequired: false })
    coverLetter?: Express.Multer.File,
  ): Promise<ApiResponseDto<JobApplicationResponseDto>> {
    const application = await this.jobApplicationService.updateJobApplication(
      jobApplicationId,
      dto,
      resume,
      coverLetter,
    );

    return {
      success: true,
      message: 'Job application saved successfully',
      data: this.entityToResponse(application),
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

  // helper functions

  entityToResponse(
    application: JobApplicationEntity,
  ): JobApplicationResponseDto {
    return {
      ...application,
      resume: application.resume?.attachmentUrl,
      coverLetter: application.coverLetter?.attachmentUrl,
    };
  }
}
