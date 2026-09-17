import { ApiProperty } from '@nestjs/swagger';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import { UuidField } from '@/shared/decorators';

/**
 * Documents the multipart/form-data body of POST /job-applications/resume.
 * Only the resume file and jobId are accepted — every candidate field
 * (name, email, phone, LinkedIn, skills, experience, education, etc.) comes
 * from parsing the resume itself (see ResumeService.uploadAndParse), never
 * from the request. jobId must reference an existing job. The file itself
 * is read via FileInterceptor/@UploadedFile(), not validated through this
 * DTO — real validation happens in ResumeFileValidatorService.
 */
export class UploadResumeDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: `Resume file. Accepted formats: ${RESUME_ACCEPTED_FORMATS}. Must be less than ${RESUME_MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
  })
  // `declare` (no runtime field emitted): multer strips this out of req.body
  // into req.file before validation ever runs, so a real class field here
  // would show up as a phantom `undefined` own-property with no
  // class-validator decorator and be flagged as unknown by
  // ValidationPipe({ forbidNonWhitelisted: true }).
  declare resume: Express.Multer.File;

  @UuidField({
    description: 'Job this application is for.',
  })
  jobId: string;
}
