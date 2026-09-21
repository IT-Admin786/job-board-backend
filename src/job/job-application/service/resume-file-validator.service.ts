import { BadRequestException, Injectable } from '@nestjs/common';

import { ValidatedResumeFile } from '@/job/job-application/types';
import { sanitizeAndValidateResumeFileName } from '@/job/job-application/utils/resume-filename-validator.util';

// Content/format validation (extension, mimetype, magic-byte signature) is
// intentionally not done here — the self-hosted Affinda Resume Parser is
// the sole validator of resume content; this only enforces the generic
// upload-safety checks required to accept a file at all. Max size is
// enforced upstream by Multer (env.FILE_UPLOAD_MAX_SIZE, applied via
// @UploadFile() on the controller method) before a request ever reaches
// this validator — resumes use the app's one global upload-size limit,
// not a size limit of their own.
@Injectable()
export class ResumeFileValidatorService {
  validate(file: Express.Multer.File | undefined): ValidatedResumeFile {
    if (!file) {
      throw new BadRequestException('Resume file is required.');
    }

    const fileName = sanitizeAndValidateResumeFileName(file.originalname);

    if (!file.buffer?.length || file.size <= 0) {
      throw new BadRequestException('Resume file cannot be empty.');
    }

    return { fileName };
  }
}
