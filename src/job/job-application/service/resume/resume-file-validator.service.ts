import { extname } from 'path';
import { BadRequestException, Injectable } from '@nestjs/common';

import {
  findResumeFileTypeDefinition,
  RESUME_MAX_FILE_SIZE_BYTES,
} from '@/job/job-application/constants';
import { validateDocxStructure } from '@/job/job-application/service/resume/resume-docx-structure-validator.util';
import { sanitizeAndValidateResumeFileName } from '@/job/job-application/service/resume/resume-filename-validator.util';
import { ResumeFileFormatEnum } from '@/job/job-application/types';

export interface ValidatedResumeFile {
  format: ResumeFileFormatEnum;
  fileName: string;
}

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
      throw new BadRequestException('Resume file must be less than 5 MB.');
    }

    const extension = extname(fileName).toLowerCase();
    const definition = findResumeFileTypeDefinition(extension);

    if (!definition || !definition.mimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported resume file format.');
    }

    if (!this.matchesSignature(file.buffer, definition.signatures)) {
      throw new BadRequestException('Invalid or corrupted resume file.');
    }

    if (definition.format === ResumeFileFormatEnum.DOCX) {
      validateDocxStructure(file.buffer);
    }

    return { format: definition.format, fileName };
  }

  private matchesSignature(
    buffer: Buffer,
    signatures: Buffer[] | null,
  ): boolean {
    if (!signatures) {
      return this.looksLikeText(buffer);
    }

    return signatures.some((signature) =>
      buffer.subarray(0, signature.length).equals(signature),
    );
  }

  private looksLikeText(buffer: Buffer): boolean {
    const sample = buffer.subarray(0, 1024);
    let suspiciousBytes = 0;

    for (const byte of sample) {
      const isPrintable =
        byte === 0x09 ||
        byte === 0x0a ||
        byte === 0x0d ||
        (byte >= 0x20 && byte <= 0x7e) ||
        byte >= 0x80;
      if (!isPrintable) suspiciousBytes++;
    }

    return suspiciousBytes / sample.length < 0.05;
  }
}
