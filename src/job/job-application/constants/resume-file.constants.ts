import { ResumeFileFormatEnum } from '@/job/job-application/types';

export const RESUME_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface ResumeFileTypeDefinition {
  format: ResumeFileFormatEnum;
  extensions: string[];
  mimeTypes: string[];
  // null means the format has no fixed magic bytes (e.g. plain text) and must
  // instead be validated heuristically.
  signatures: Buffer[] | null;
}

const RESUME_FILE_TYPE_DEFINITIONS: ResumeFileTypeDefinition[] = [
  {
    format: ResumeFileFormatEnum.PDF,
    extensions: ['.pdf'],
    mimeTypes: ['application/pdf'],
    signatures: [Buffer.from('%PDF-', 'ascii')],
  },
  {
    format: ResumeFileFormatEnum.DOCX,
    extensions: ['.docx'],
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    signatures: [Buffer.from([0x50, 0x4b, 0x03, 0x04])],
  },
  {
    format: ResumeFileFormatEnum.DOC,
    extensions: ['.doc'],
    mimeTypes: ['application/msword'],
    signatures: [Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])],
  },
  {
    format: ResumeFileFormatEnum.JPEG,
    extensions: ['.jpg', '.jpeg'],
    mimeTypes: ['image/jpeg'],
    signatures: [Buffer.from([0xff, 0xd8, 0xff])],
  },
  {
    format: ResumeFileFormatEnum.PNG,
    extensions: ['.png'],
    mimeTypes: ['image/png'],
    signatures: [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  },
  {
    format: ResumeFileFormatEnum.GIF,
    extensions: ['.gif'],
    mimeTypes: ['image/gif'],
    signatures: [
      Buffer.from('GIF87a', 'ascii'),
      Buffer.from('GIF89a', 'ascii'),
    ],
  },
  {
    format: ResumeFileFormatEnum.TXT,
    extensions: ['.txt'],
    mimeTypes: ['text/plain'],
    signatures: null,
  },
  {
    format: ResumeFileFormatEnum.RTF,
    extensions: ['.rtf'],
    mimeTypes: ['application/rtf', 'text/rtf'],
    signatures: [Buffer.from('{\\rtf1', 'ascii')],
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
    definition.extensions.includes(extension),
  );
}
