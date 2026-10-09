import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  UploadedFile as NestUploadedFile,
  UploadedFiles as NestUploadedFiles,
  Type,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  getSchemaPath,
} from '@nestjs/swagger';
import { Request } from 'express';
import { memoryStorage } from 'multer';

import { env } from '@/env';
import {
  UploadFileOptions,
  UploadFilesOptions,
  UploadOptions,
} from '@/shared/types';
import { ParseFileValidations } from './pipes';

function buildBodySchema(
  fileProperties: Record<string, Record<string, unknown>>,
  bodyDto?: Type<unknown>,
) {
  const fileSchemaObject = {
    type: 'object' as const,
    properties: fileProperties,
  };

  if (!bodyDto) {
    return fileSchemaObject;
  }

  return {
    allOf: [{ $ref: getSchemaPath(bodyDto) }, fileSchemaObject],
  };
}

export function UploadFile(fieldName: string, options: UploadFileOptions = {}) {
  const { maxSize = env.FILE_UPLOAD_MAX_SIZE, bodyDto } = options;

  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ...(bodyDto ? [ApiExtraModels(bodyDto)] : []),
    ApiBody({
      schema: buildBodySchema(
        { [fieldName]: { type: 'string', format: 'binary' } },
        bodyDto,
      ),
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
  options: UploadFilesOptions = {},
) {
  const {
    maxSize = env.FILE_UPLOAD_MAX_SIZE,
    maxCount = env.FILE_UPLOAD_MAX_FILES,
    bodyDto,
  } = options;

  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ...(bodyDto ? [ApiExtraModels(bodyDto)] : []),
    ApiBody({
      schema: buildBodySchema(
        {
          [fieldName]: {
            type: 'array',
            items: { type: 'string', format: 'binary' },
          },
        },
        bodyDto,
      ),
    }),
    UseInterceptors(
      FilesInterceptor(fieldName, maxCount, {
        storage: memoryStorage(),
        limits: { fileSize: maxSize },
      }),
    ),
  );
}

// Method decorator: enables multipart parsing for one file under each of
// several fields (e.g. resume + coverLetter). Stacking UploadFile instead
// doesn't work - each adds its own multer interceptor and only one survives.
export function UploadFileFields(
  fieldNames: string[],
  options: UploadFileOptions = {},
) {
  const { maxSize = env.FILE_UPLOAD_MAX_SIZE, bodyDto } = options;

  return applyDecorators(
    ApiConsumes('multipart/form-data'),
    ...(bodyDto ? [ApiExtraModels(bodyDto)] : []),
    ApiBody({
      schema: buildBodySchema(
        Object.fromEntries(
          fieldNames.map((name) => [
            name,
            { type: 'string', format: 'binary' },
          ]),
        ),
        bodyDto,
      ),
    }),
    UseInterceptors(
      FileFieldsInterceptor(
        fieldNames.map((name) => ({ name, maxCount: 1 })),
        {
          storage: memoryStorage(),
          limits: { fileSize: maxSize },
        },
      ),
    ),
  );
}

const UploadedFieldFile = createParamDecorator(
  (fieldName: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const files = request.files as
      Record<string, Express.Multer.File[]> | undefined;

    return files?.[fieldName]?.[0];
  },
);

// Parameter decorator: extracts + validates one field's file from UploadFileFields.
export function UploadedFileField(
  fieldName: string,
  options: UploadOptions = {},
) {
  return UploadedFieldFile(
    fieldName,
    ParseFileValidations({ ...options, fieldName }),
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
