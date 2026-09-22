import {
  BadRequestException,
  Injectable,
  UploadedFile as NestUploadedFile,
  PipeTransform,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { env } from '@/env';
import { ValidatedResumeFile } from '@/job/job-application/types';
import { sanitizeAndValidateResumeFileName } from '@/job/job-application/utils/resume-filename-validator.util';
import { UuidField } from '@/shared/decorators';

/**
 * Documents the multipart/form-data body of POST /job-applications/resume.
 * Only the resume file and jobId are accepted — every candidate field
 * (name, email, phone, LinkedIn, skills, experience, education, etc.) comes
 * from parsing the resume itself (see ResumeService.uploadAndParse), never
 * from the request. jobId must reference an existing job. The file itself
 * is read via FileInterceptor/@UploadedFile(), not validated through this
 * DTO — real validation happens in ResumeFileValidationPipe, declared
 * below and applied via UploadedResumeFile(), since class-validator has no
 * way to decorate it (see the comment on `resume` below).
 */
export class UploadResumeDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: `Resume file. Must be less than ${env.FILE_UPLOAD_MAX_SIZE / (1024 * 1024)} MB. The self-hosted Affinda Resume Parser validates and parses the file's content.`,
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

// The uploaded file plus its sanitized fileName, derived while validating it
// — so a caller never has to redo that derivation just to obtain it.
export type ValidatedUploadedResumeFile = Express.Multer.File &
  ValidatedResumeFile;

// A multipart file field can't carry class-validator decorators (see
// `resume` above), so this pipe is this request's equivalent of DTO
// validation for it — the sole place a resume file is validated, so every
// check it runs (filename sanitization) executes exactly once, declared at
// the request-binding layer. Max size is enforced earlier, at the
// Multer/interceptor layer (see @UploadFile('resume') on the controller
// method).
//
// Content/format validation (extension, mimetype, magic-byte signature) is
// intentionally not done here — the self-hosted Affinda Resume Parser is
// the sole validator of resume content; this only enforces the generic
// upload-safety checks required to accept a file at all.
@Injectable()
class ResumeFileValidationPipe implements PipeTransform<
  Express.Multer.File | undefined,
  ValidatedUploadedResumeFile
> {
  transform(
    file: Express.Multer.File | undefined,
  ): ValidatedUploadedResumeFile {
    if (!file) {
      throw new BadRequestException('Resume file is required.');
    }

    const fileName = sanitizeAndValidateResumeFileName(file.originalname);

    if (!file.buffer?.length || file.size <= 0) {
      throw new BadRequestException('Resume file cannot be empty.');
    }

    return { ...file, fileName };
  }
}

// Parameter decorator for POST /job-applications/resume's `resume` field —
// extracts + validates it in one place (see ResumeFileValidationPipe).
export function UploadedResumeFile() {
  return NestUploadedFile(new ResumeFileValidationPipe());
}
