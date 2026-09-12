import {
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
  ResumeApplicantDataDto,
  UploadResumeDto,
} from '@/job/job-application/dto';
import { ResumeUploadExceptionFilter } from '@/job/job-application/filters/resume-upload-exception.filter';
import { ResumeUploadService } from '@/job/job-application/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('job-applications')
@ApiTags('Job Applications Public')
export class JobApplicationsPublicController {
  constructor(private readonly resumeUploadService: ResumeUploadService) {}

  @Post('resume/upload')
  @UseFilters(ResumeUploadExceptionFilter)
  @UseInterceptors(
    FileInterceptor('resume', {
      storage: memoryStorage(),
      limits: { fileSize: RESUME_MAX_FILE_SIZE_BYTES - 1, files: 1, fields: 0 },
    }),
  )
  @ApiOperation({
    summary:
      'Upload a resume and extract job-application candidate data from it',
    description: `Accepts a single resume file (field name "resume"), extracts its text, and maps the result onto the subset of job_applications fields (firstName, middleName, lastName, primaryMobile, alternateMobile, yearsOfExperience) that can plausibly come from a resume. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. Images are accepted but not parsed, since OCR is not available in this project. File size must be greater than 0 bytes and less than 5 MB. Nothing is persisted by this endpoint.`,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadResumeDto })
  @ApiSuccessResponse(
    ResumeApplicantDataDto,
    'Resume uploaded and processed successfully',
  )
  async uploadResume(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeApplicantDataDto>> {
    const data = await this.resumeUploadService.processResume(file);

    return {
      success: true,
      message: 'Resume uploaded and processed successfully',
      data,
    };
  }
}
