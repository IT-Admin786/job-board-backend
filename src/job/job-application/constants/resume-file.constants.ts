import { env } from '@/env';
import {
  ResumeFileExtensionEnum,
  ResumeFileFormatEnum,
  ResumeFileMimeTypeEnum,
} from '@/job/job-application/types';

export const RESUME_MAX_FILE_SIZE_BYTES =
  env.RESUME_MAX_FILE_SIZE_MB * 1024 * 1024;

interface ResumeFileTypeDefinition {
  format: ResumeFileFormatEnum;
  extensions: ResumeFileExtensionEnum[];
  mimeTypes: ResumeFileMimeTypeEnum[];
  signatures: Buffer[];
}

const RESUME_FILE_TYPE_DEFINITIONS: ResumeFileTypeDefinition[] = [
  {
    format: ResumeFileFormatEnum.PDF,
    extensions: [ResumeFileExtensionEnum.PDF],
    mimeTypes: [ResumeFileMimeTypeEnum.PDF],
    signatures: [Buffer.from('%PDF-', 'ascii')],
  },
  {
    format: ResumeFileFormatEnum.DOCX,
    extensions: [ResumeFileExtensionEnum.DOCX],
    mimeTypes: [ResumeFileMimeTypeEnum.DOCX],
    signatures: [Buffer.from([0x50, 0x4b, 0x03, 0x04])],
  },
  {
    format: ResumeFileFormatEnum.DOC,
    extensions: [ResumeFileExtensionEnum.DOC],
    mimeTypes: [ResumeFileMimeTypeEnum.DOC],
    signatures: [Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])],
  },
  {
    format: ResumeFileFormatEnum.JPEG,
    extensions: [ResumeFileExtensionEnum.JPG, ResumeFileExtensionEnum.JPEG],
    mimeTypes: [ResumeFileMimeTypeEnum.JPEG],
    signatures: [Buffer.from([0xff, 0xd8, 0xff])],
  },
  {
    format: ResumeFileFormatEnum.PNG,
    extensions: [ResumeFileExtensionEnum.PNG],
    mimeTypes: [ResumeFileMimeTypeEnum.PNG],
    signatures: [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  },
  {
    // Plain text has no magic-byte signature to check — content is instead
    // sanity-checked as text (no NUL bytes) in ResumeFileValidatorService.
    format: ResumeFileFormatEnum.TXT,
    extensions: [ResumeFileExtensionEnum.TXT],
    mimeTypes: [ResumeFileMimeTypeEnum.TXT],
    signatures: [],
  },
];

export const RESUME_ALLOWED_EXTENSIONS = RESUME_FILE_TYPE_DEFINITIONS.flatMap(
  (definition) => definition.extensions,
);

export const RESUME_ALLOWED_MIME_TYPES = RESUME_FILE_TYPE_DEFINITIONS.flatMap(
  (definition) => definition.mimeTypes,
);

export const RESUME_ACCEPTED_FORMATS = RESUME_ALLOWED_EXTENSIONS.join(', ');

export function findResumeFileTypeDefinition(
  extension: string,
): ResumeFileTypeDefinition | undefined {
  return RESUME_FILE_TYPE_DEFINITIONS.find((definition) =>
    definition.extensions.includes(extension as ResumeFileExtensionEnum),
  );
}
