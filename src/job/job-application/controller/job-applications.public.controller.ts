import { Body, Controller, Post, UploadedFile } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import {
  ResumeUploadResponseDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { ResumeService } from '@/job/job-application/service';
import { toResumeUploadResponseDto } from '@/job/job-application/utils';
import { ApiSuccessResponse, UploadFile } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('resume')
  @UploadFile('file', RESUME_MAX_FILE_SIZE_BYTES - 1)
  @ApiOperation({
    summary: 'Upload a resume and parse it via a self-hosted Affinda parser',
    description: `Accepts a single resume file (field name "file") and stores it, sends it to the self-hosted Affinda Resume Parser for parsing, and normalizes the result. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. Pass jobApplicationId to associate and persist the parsed candidate data onto an existing job application; omit it to upload/parse a resume standalone (e.g. before an application exists) — a later call can associate it once an application is created. The uploaded file is always kept, even if parsing fails — check resume.status in the response ("parsed" vs "parse_failed").`,
  })
  @ApiBody({ type: UploadResumeDto })
  @ApiSuccessResponse(ResumeUploadResponseDto, 'Resume uploaded successfully')
  async uploadResume(
    @Body() dto: UploadResumeDto,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const result = await this.resumeService.uploadAndParse(
      dto.jobApplicationId ?? null,
      file,
    );

    return {
      success: true,
      message: 'Resume uploaded successfully',
      data: toResumeUploadResponseDto(result),
    };
  }
}
