import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import { UuidField } from '@/shared/decorators';

/**
 * Documents the multipart/form-data body of POST /job-applications/resume.
 * The file itself is read via FileInterceptor/@UploadedFile(), not validated
 * through this DTO — real validation happens in ResumeFileValidatorService.
 * jobApplicationId is a real, validated field: when present the resume is
 * associated with and persisted against that job application; when absent
 * the resume is stored/parsed standalone (see ResumeService.uploadAndParse).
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
  declare file: Express.Multer.File;

  // Multipart form fields can't truly be "absent" from some clients (e.g.
  // Swagger UI's "Send empty value") — they arrive as an empty string
  // instead. @IsOptional() only exempts null/undefined, so without this an
  // empty string would still fail @IsUUID(). Treat '' the same as omitted.
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? undefined : value,
  )
  @UuidField({
    description:
      'Existing job application to associate this resume with. Omit (or send empty) to upload a resume standalone.',
    optional: true,
  })
  jobApplicationId?: string;
}
