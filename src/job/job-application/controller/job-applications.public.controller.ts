import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import {
  ResumeUploadResponseDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { ResumeUploadExceptionFilter } from '@/job/job-application/filters/resume-upload-exception.filter';
import { ResumeService } from '@/job/job-application/service';
import { ResumeUploadResult } from '@/job/job-application/types';
import { ApiSuccessResponse, UuidParam } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('resume')
  @UseFilters(ResumeUploadExceptionFilter)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: RESUME_MAX_FILE_SIZE_BYTES - 1, files: 1, fields: 1 },
    }),
  )
  @ApiOperation({
    summary: 'Upload a resume and parse it via a self-hosted Affinda parser',
    description: `Accepts a single resume file (field name "file") and stores it, sends it to the self-hosted Affinda Resume Parser for parsing, and normalizes the result. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. Pass jobApplicationId to associate and persist the parsed candidate data onto an existing job application; omit it to upload/parse a resume standalone (e.g. before an application exists) — a later call can associate it once an application is created. The uploaded file is always kept, even if parsing fails — check resume.status in the response ("parsed" vs "parse_failed") and retry via POST resume/:jobAttachmentId/reparse if needed.`,
  })
  @ApiConsumes('multipart/form-data')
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
      data: this.toResponseData(result),
    };
  }

  @Post('resume/:jobAttachmentId/reparse')
  @ApiOperation({
    summary: 'Retry Affinda parsing for an already-uploaded resume',
    description:
      'Re-attempts Affinda parsing for a resume that previously failed to parse, without re-uploading the file. Bounded by RESUME_PARSE_MAX_ATTEMPTS.',
  })
  @ApiSuccessResponse(ResumeUploadResponseDto, 'Resume re-parsed successfully')
  async reparseResume(
    @UuidParam('jobAttachmentId') jobAttachmentId: string,
  ): Promise<ApiResponseDto<ResumeUploadResponseDto>> {
    const result = await this.resumeService.reparse(jobAttachmentId);

    return {
      success: true,
      message: 'Resume re-parsed successfully',
      data: this.toResponseData(result),
    };
  }

  private toResponseData(result: ResumeUploadResult): ResumeUploadResponseDto {
    return {
      applicationId: result.jobApplicationId,
      resume: {
        attachmentId: result.jobAttachmentId,
        filename: result.fileName,
        mimeType: result.mimeType,
        size: result.size,
        status: result.status,
        parsedAt: result.parsedAt,
      },
      candidate: result.candidate,
    };
  }
}
