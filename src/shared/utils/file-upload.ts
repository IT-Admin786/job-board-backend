import { relative, sep } from 'path';
import type { Response } from 'express';

import { ATTACHMENT_ONLY_UPLOAD_FOLDERS } from '@/shared/constants';
import {
  FileMetadata,
  FileUploadFolderEnum,
  MediaTypeEnum,
  UploadResult,
} from '@/shared/types';

// Filename columns (media.file_name, job_attachments.name, ...) are 255 long.
const FILE_NAME_MAX_LENGTH = 255;

export function mediaTypeFromMimeType(mimeType: string): MediaTypeEnum {
  if (mimeType.startsWith('image/')) {
    return MediaTypeEnum.IMAGE;
  }

  if (mimeType.startsWith('video/')) {
    return MediaTypeEnum.VIDEO;
  }

  if (mimeType.startsWith('text/')) {
    return MediaTypeEnum.TEXT;
  }

  return MediaTypeEnum.DOCUMENT;
}

// Single place an upload is turned into stored metadata. fileUrl defaults to
// the provider's URL; private uploads pass their storage key instead.
export function toFileMetadata(
  file: Express.Multer.File,
  result: UploadResult,
  fileUrl: string = result.url,
): FileMetadata {
  return {
    fileName: file.originalname.slice(0, FILE_NAME_MAX_LENGTH),
    fileUrl,
    mediaType: mediaTypeFromMimeType(result.mimeType),
    mimeType: result.mimeType,
    fileSize: result.size,
  };
}

// Per-candidate folder, e.g. candidates/<contactId>/resumes. contactId always
// comes from the authenticated session (a UUID), never from request input.
export function candidateFolder(
  contactId: string,
  folder: FileUploadFolderEnum,
): string {
  return `${FileUploadFolderEnum.CANDIDATES}/${contactId}/${folder}`;
}

// setHeaders for the public /uploads static route (main.ts). nosniff stops
// browsers guessing a type from the content; resumes and cover letters are
// always downloaded rather than rendered, which also covers files stored
// before extensions came from the validated mime type.
export function setPublicUploadHeaders(rootPath: string) {
  return (response: Response, filePath: string) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');

    const [folder] = relative(rootPath, filePath).split(sep);

    if (ATTACHMENT_ONLY_UPLOAD_FOLDERS.includes(folder)) {
      response.setHeader('Content-Disposition', 'attachment');
    }
  };
}
