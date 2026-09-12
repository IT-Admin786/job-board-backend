import { ApiProperty } from '@nestjs/swagger';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';

/**
 * Documents the multipart/form-data body of POST resume/upload. The actual
 * file is read via FileInterceptor/@UploadedFile(), not validated through
 * this DTO — real validation happens in ResumeFileValidatorService.
 */
export class UploadResumeDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: `Resume file. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. Must be less than ${RESUME_MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
  })
  resume: Express.Multer.File;
}
