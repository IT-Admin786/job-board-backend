import { BadRequestException, Injectable } from '@nestjs/common';

import { env } from '@/env';
import { RESUME_MAX_FILE_SIZE_BYTES } from '@/job/job-application/constants';
import { ValidatedResumeFile } from '@/job/job-application/types';
import { sanitizeAndValidateResumeFileName } from '@/job/job-application/utils/resume-filename-validator.util';

// Content/format validation (extension, mimetype, magic-byte signature) is
// intentionally not done here — the self-hosted Affinda Resume Parser is
// the sole validator of resume content; this only enforces the generic
// upload-safety checks required to accept a file at all.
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

    if (file.size >= RESUME_MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        `Resume file must be less than ${env.RESUME_MAX_FILE_SIZE_MB} MB.`,
      );
    }

    return { fileName };
  }
}
