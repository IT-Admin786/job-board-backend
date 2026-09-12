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
  RESUME_ALLOWED_EXTENSIONS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import { ResumeApplicantDataDto } from '@/job/job-application/dto';
import { ResumeUploadExceptionFilter } from '@/job/job-application/filters/resume-upload-exception.filter';
import { ResumeUploadService } from '@/job/job-application/service/resume';
import { mapParsedResumeToJobApplicationFields } from '@/job/job-application/service/resume/resume-job-application-mapper.util';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

const ACCEPTED_FORMATS = RESUME_ALLOWED_EXTENSIONS.join(', ');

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
    description: `Accepts a single resume file (field name "resume"), extracts its text, and maps the result onto the subset of job_applications fields (firstName, middleName, lastName, primaryMobile, alternateMobile, yearsOfExperience) that can plausibly come from a resume. Accepted formats: ${ACCEPTED_FORMATS}. Images are accepted but not parsed, since OCR is not available in this project. File size must be greater than 0 bytes and less than 5 MB. Nothing is persisted by this endpoint.`,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['resume'],
      properties: {
        resume: {
          type: 'string',
          format: 'binary',
          description: `Resume file. Accepted formats: ${ACCEPTED_FORMATS}. Must be less than 5 MB.`,
        },
      },
    },
  })
  @ApiSuccessResponse(
    ResumeApplicantDataDto,
    'Resume uploaded and processed successfully',
  )
  async uploadResume(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponseDto<ResumeApplicantDataDto>> {
    const parsed = await this.resumeUploadService.processResume(file);
    const data = mapParsedResumeToJobApplicationFields(parsed);

    return {
      success: true,
      message: 'Resume uploaded and processed successfully',
      data,
    };
  }
}
