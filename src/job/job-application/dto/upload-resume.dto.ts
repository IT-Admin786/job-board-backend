import {
  Injectable,
  UploadedFile as NestUploadedFile,
  PipeTransform,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import {
  RESUME_ACCEPTED_FORMATS,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import { ResumeFileValidatorService } from '@/job/job-application/service/resume-file-validator.service';
import { ValidatedResumeFile } from '@/job/job-application/types';
import { UuidField } from '@/shared/decorators';

/**
 * Documents the multipart/form-data body of POST /job-applications/resume.
 * Only the resume file and jobId are accepted — every candidate field
 * (name, email, phone, LinkedIn, skills, experience, education, etc.) comes
 * from parsing the resume itself (see ResumeService.uploadAndParse), never
 * from the request. jobId must reference an existing job. The file itself
 * is read via FileInterceptor/@UploadedFile(), not validated through this
 * DTO — real validation happens in ResumeFileValidatorService, declared
 * below and applied via UploadedResumeFile(), since class-validator has no
 * way to decorate it (see the comment on `resume` below).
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

// The uploaded file plus what ResumeFileValidatorService derived while
// validating it (sanitized fileName / detected format) — so a caller never
// has to call validate() a second time just to obtain them.
export type ValidatedUploadedResumeFile = Express.Multer.File &
  ValidatedResumeFile;

// A multipart file field can't carry class-validator decorators (see
// `resume` above), so this pipe is this request's equivalent of DTO
// validation for it: it's the sole place ResumeFileValidatorService.validate()
// is called, so every check it runs (magic-byte signature, DOCX/ZIP
// structure, plaintext sanity, filename sanitization, size/type) executes
// exactly once, declared at the request-binding layer rather than
// duplicated between a pipe and the service.
@Injectable()
class ResumeFileValidationPipe implements PipeTransform<
  Express.Multer.File | undefined,
  ValidatedUploadedResumeFile
> {
  private readonly fileValidator = new ResumeFileValidatorService();

  transform(
    file: Express.Multer.File | undefined,
  ): ValidatedUploadedResumeFile {
    const { format, fileName } = this.fileValidator.validate(file);

    // validate() above already throws when `file` is undefined, so it's
    // guaranteed present here.
    return { ...(file as Express.Multer.File), format, fileName };
  }
}

// Parameter decorator for POST /job-applications/resume's `resume` field —
// extracts + validates it in one place (see ResumeFileValidationPipe).
export function UploadedResumeFile() {
  return NestUploadedFile(new ResumeFileValidationPipe());
}
