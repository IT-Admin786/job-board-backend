import { extname } from 'path';
import {
  BadRequestException,
  FileTypeValidator,
  FileTypeValidatorOptions,
  HttpStatus,
  ParseFilePipeBuilder,
} from '@nestjs/common';

import { env } from '@/env';
import { FILE_EXTENSIONS_BY_MIME_TYPE } from '@/shared/constants';
import { regexEscapePattern } from '@/shared/constants/regex';
import { UploadOptions } from '@/shared/types';
import { capitalize } from '@/shared/utils';

function toMimeTypePattern(mimeTypes: string[]): RegExp {
  const escaped = mimeTypes.map((type) =>
    type.replace(regexEscapePattern, '\\$&'),
  );

  return new RegExp(`^(${escaped.join('|')})$`);
}

// Legacy Office files (.xls, .doc) are OLE compound files - magic-number
// detection only reports the generic container type, never their own type.
const COMPOUND_FILE_SIGNATURE = Buffer.from('d0cf11e0a1b11ae1', 'hex');
const LEGACY_EXCEL_MIME_TYPE = 'application/vnd.ms-excel';
const LEGACY_WORD_MIME_TYPE = 'application/msword';

function isCompoundFile(file: Express.Multer.File): boolean {
  return !!file.buffer?.subarray(0, 8).equals(COMPOUND_FILE_SIGNATURE);
}

// e.g. "PDF, DOC, DOCX, JPG, JPEG and PNG"
function toFormatsLabel(mimeTypes: string[]): string {
  const formats = mimeTypes.flatMap((type) =>
    (FILE_EXTENSIONS_BY_MIME_TYPE[type] ?? []).map((extension) =>
      extension.slice(1).toUpperCase(),
    ),
  );

  return formats.length > 1
    ? `${formats.slice(0, -1).join(', ')} and ${formats.at(-1)}`
    : formats.join('');
}

// FileTypeValidator checks the file's magic number, which plain-text formats
// (txt, csv, ...) don't have, so they'd always be rejected. Only for files the
// client declares as text/* does this fall back to the declared mimetype - and
// even then a file whose bytes reveal a binary type must still be allowed.
class MagicNumberFileTypeValidator extends FileTypeValidator {
  private readonly textFallback = new FileTypeValidator({
    fileType: this.validationOptions.fileType,
    fallbackToMimetype: true,
  });

  constructor(
    options: FileTypeValidatorOptions,
    private readonly matchExtension = false,
  ) {
    super(options);
  }

  async isValid(file?: Express.Multer.File): Promise<boolean> {
    // The declared type is what gets stored and decides the stored file's
    // extension, so it must be allowed too - not just the magic bytes.
    // Otherwise a PDF sent as "text/html" passes the text fallback and is
    // saved as HTML.
    if (file && !this.isAllowedType(file.mimetype)) {
      return false;
    }

    // The filename can't claim another type than the file is declared as.
    if (file && this.matchExtension && !this.hasMatchingExtension(file)) {
      return false;
    }

    if (file?.mimetype === LEGACY_WORD_MIME_TYPE) {
      return isCompoundFile(file);
    }

    // The content must be exactly the declared type, not just any allowed one
    // (PNG bytes sent as a PDF would otherwise be stored as .pdf).
    if (file && this.matchExtension) {
      return new FileTypeValidator({
        fileType: toMimeTypePattern([file.mimetype]),
      }).isValid(file);
    }

    if (file?.mimetype?.startsWith('text/')) {
      return this.textFallback.isValid(file);
    }

    // Windows browsers also send .csv files as application/vnd.ms-excel, so
    // a real .xls (compound file) or a signature-less text file is accepted.
    if (file?.mimetype === LEGACY_EXCEL_MIME_TYPE) {
      if (isCompoundFile(file)) {
        return true;
      }

      return this.textFallback.isValid(file);
    }

    return super.isValid(file);
  }

  private hasMatchingExtension(file: Express.Multer.File): boolean {
    const extension = extname(file.originalname ?? '').toLowerCase();

    return (FILE_EXTENSIONS_BY_MIME_TYPE[file.mimetype] ?? []).includes(
      extension,
    );
  }

  private isAllowedType(mimeType: string | undefined): boolean {
    const { fileType } = this.validationOptions;

    return fileType instanceof RegExp
      ? fileType.test(mimeType ?? '')
      : mimeType === fileType;
  }
}

export function ParseFileValidations(options: UploadOptions = {}) {
  const mimeTypes = options.mimeTypes ?? env.FILE_UPLOAD_ALLOWED_MIME_TYPES;
  const maxSize = options.maxSize ?? env.FILE_UPLOAD_MAX_SIZE;

  return new ParseFilePipeBuilder()
    .addValidator(
      new MagicNumberFileTypeValidator(
        {
          fileType: toMimeTypePattern(mimeTypes),
          ...(options.matchExtension && {
            errorMessage: `Only ${toFormatsLabel(mimeTypes)} files are allowed`,
          }),
        },
        options.matchExtension,
      ),
    )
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
