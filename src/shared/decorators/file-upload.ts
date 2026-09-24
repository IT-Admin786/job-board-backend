import {
  applyDecorators,
  UploadedFile as NestUploadedFile,
  UploadedFiles as NestUploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';

import { env } from '@/env';
import { UploadOptions } from '@/shared/types';
import { ParseFileValidations } from './pipes';

// Method decorator: enables multipart parsing for a single file field.
export function UploadFile(
  fieldName: string,
  maxSize: number = env.FILE_UPLOAD_MAX_SIZE,
) {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          [fieldName]: { type: 'string', format: 'binary' },
        },
      },
    }),
    UseInterceptors(
      FileInterceptor(fieldName, {
        storage: memoryStorage(),
        limits: { fileSize: maxSize },
      }),
    ),
  );
}

// Method decorator: enables multipart parsing for multiple files under one field.
export function UploadFiles(
  fieldName: string,
  maxCount: number = env.FILE_UPLOAD_MAX_FILES,
) {
  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          [fieldName]: {
            type: 'array',
            items: { type: 'string', format: 'binary' },
          },
        },
      },
    }),
    UseInterceptors(
      FilesInterceptor(fieldName, maxCount, {
        storage: memoryStorage(),
        limits: { fileSize: env.FILE_UPLOAD_MAX_SIZE },
      }),
    ),
  );
}

// Parameter decorator: extracts + validates the uploaded file.
export function UploadedFile(options: UploadOptions = {}) {
  return NestUploadedFile(ParseFileValidations(options));
}

// Parameter decorator: extracts + validates the uploaded files.
export function UploadedFiles(options: UploadOptions = {}) {
  return NestUploadedFiles(ParseFileValidations(options));
}
