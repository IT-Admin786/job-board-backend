import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import {
  ResumeUploadResponseDto,
  UploadedResumeFile,
  UploadResumeDto,
} from '@/job/job-application/dto';
import type { ValidatedUploadedResumeFile } from '@/job/job-application/dto';
import { ResumeService } from '@/job/job-application/service';
import { toResumeUploadResponseDto } from '@/job/job-application/utils';
import { ApiSuccessResponse, UploadFile } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('resume')
  @UploadFile('resume', RESUME_MAX_FILE_SIZE_BYTES - 1)
  @ApiOperation({
    summary: 'Upload a resume and parse it via a self-hosted Affinda parser',
    description: `Accepts only a resume file (field name "resume") and a jobId. jobId must reference an existing job. The resume is stored, sent to the self-hosted Affinda Resume Parser, and normalized — all candidate fields (name, email, phone, LinkedIn, skills, experience, education, etc.) are persisted from that parsed result, never from the request. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. The uploaded file is always kept, even if parsing fails — check resume.status in the response ("parsed" vs "parse_failed").`,
  })
  @ApiBody({ type: UploadResumeDto })
  @ApiSuccessResponse(ResumeUploadResponseDto, 'Resume uploaded successfully')
  async uploadResume(
    @Body() dto: UploadResumeDto,
    @UploadedResumeFile() resume: ValidatedUploadedResumeFile,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const result = await this.resumeService.uploadAndParse(dto.jobId, resume);

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeUploadResponseDto(result),
    };
  }
}
