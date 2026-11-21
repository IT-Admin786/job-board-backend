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

// Single place an upload is turned into stored metadata.
export function toFileMetadata(
  file: Express.Multer.File,
  result: UploadResult,
): FileMetadata {
  return {
    fileName: file.originalname.slice(0, FILE_NAME_MAX_LENGTH),
    fileUrl: result.url,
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
