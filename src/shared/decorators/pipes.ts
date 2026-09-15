import { HttpStatus, ParseFilePipeBuilder } from '@nestjs/common';

import { env } from '@/env';
import { UploadOptions } from '@/shared/types';

function toMimeTypePattern(mimeTypes: string[]): RegExp {
  const escaped = mimeTypes.map((type) =>
    type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  );

  return new RegExp(`^(${escaped.join('|')})$`);
}

export function ParseFileValidations(options: UploadOptions = {}) {
  const mimeTypes = options.mimeTypes ?? env.FILE_UPLOAD_ALLOWED_MIME_TYPES;
  const maxSize = options.maxSize ?? env.FILE_UPLOAD_MAX_SIZE;

  return new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: toMimeTypePattern(mimeTypes) })
    .addMaxSizeValidator({ maxSize })
    .build({ errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY });
}
