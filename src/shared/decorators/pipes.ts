import {
  BadRequestException,
  HttpStatus,
  ParseFilePipeBuilder,
} from '@nestjs/common';

import { env } from '@/env';
import { regexEscapePattern } from '@/shared/constants/regex';
import { UploadOptions } from '@/shared/types';
import { capitalize } from '@/shared/utils';

function toMimeTypePattern(mimeTypes: string[]): RegExp {
  const escaped = mimeTypes.map((type) =>
    type.replace(regexEscapePattern, '\\$&'),
  );

  return new RegExp(`^(${escaped.join('|')})$`);
}

export function ParseFileValidations(options: UploadOptions = {}) {
  const mimeTypes = options.mimeTypes ?? env.FILE_UPLOAD_ALLOWED_MIME_TYPES;
  const maxSize = options.maxSize ?? env.FILE_UPLOAD_MAX_SIZE;

  return new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: toMimeTypePattern(mimeTypes) })
    .addMaxSizeValidator({ maxSize })
    .build({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      fileIsRequired: options.fileIsRequired ?? true,
      exceptionFactory: (error) => {
        if (error === 'File is required' && options.fieldName) {
          throw new BadRequestException(
            `${capitalize(options.fieldName)} is required`,
          );
        }
        throw new BadRequestException(error);
      },
    });
}
