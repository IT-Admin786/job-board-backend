import { extname } from 'path';
import { BadRequestException, Injectable } from '@nestjs/common';

import { env } from '@/env';
import {
  findResumeFileTypeDefinition,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import {
  ResumeFileFormatEnum,
  ResumeFileMimeTypeEnum,
  ValidatedResumeFile,
} from '@/job/job-application/types';
import { validateDocxStructure } from '@/job/job-application/utils/resume-docx-structure-validator.util';
import { sanitizeAndValidateResumeFileName } from '@/job/job-application/utils/resume-filename-validator.util';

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

    const extension = extname(fileName).toLowerCase();
    const definition = findResumeFileTypeDefinition(extension);

    if (
      !definition ||
      !definition.mimeTypes.includes(file.mimetype as ResumeFileMimeTypeEnum)
    ) {
      throw new BadRequestException('Unsupported resume file format.');
    }

    if (definition.format === ResumeFileFormatEnum.TXT) {
      if (!this.isPlainText(file.buffer)) {
        throw new BadRequestException('Invalid or corrupted resume file.');
      }
    } else if (!this.matchesSignature(file.buffer, definition.signatures)) {
      throw new BadRequestException('Invalid or corrupted resume file.');
    }

    if (definition.format === ResumeFileFormatEnum.DOCX) {
      validateDocxStructure(file.buffer);
    }

    return { format: definition.format, fileName };
  }

  private matchesSignature(buffer: Buffer, signatures: Buffer[]): boolean {
    return signatures.some((signature) =>
      buffer.subarray(0, signature.length).equals(signature),
    );
  }

  // Plain text has no magic bytes to check. A NUL byte essentially never
  // appears in genuine text, so its presence (checked over a bounded prefix,
  // not the whole buffer) is a standard, cheap signal that the content is
  // actually binary data wearing a .txt extension.
  private isPlainText(buffer: Buffer): boolean {
    const sampleSize = Math.min(buffer.length, 8000);
    return !buffer.subarray(0, sampleSize).includes(0);
  }
}
