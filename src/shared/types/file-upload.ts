import { Type } from '@nestjs/common';

import { MediaTypeEnum } from './common';

export enum FileUploadProviderEnum {
  LOCAL = 'local',
  CLOUDINARY = 'cloudinary',
}

export enum FileUploadFolderEnum {
  TEST = 'test',
  RESUMES = 'resumes',
  COVER_LETTERS = 'cover-letters',
  DOCUMENTS = 'documents',
  CERTIFICATES = 'certificates',
  // Root of per-candidate folders - see candidateFolder().
  CANDIDATES = 'candidates',
  PROFILE_IMAGES = 'profile-images',
  BLOG_FEATURED_IMAGES = 'blogs/featured-images',
  BLOG_MEDIA = 'blogs/media',
  DATA_IMPORTS = 'data-imports',
}

export type UploadFileOptions = {
  maxSize?: number;
  // Merges this DTO's own @ApiProperty fields into the Swagger body alongside
  // the file field. Without it, @ApiBody only ever declares the file - any
  // other body fields the endpoint accepts would otherwise be silently dropped
  // from the docs, since @ApiBody replaces the schema rather than adding to it.
  bodyDto?: Type<unknown>;
};

export type UploadFilesOptions = UploadFileOptions & {
  maxCount?: number;
};

export type UploadOptions = {
  mimeTypes?: string[];
  maxSize?: number;
  fieldName?: string;
  // Defaults to true - set false when the file field is optional.
  fileIsRequired?: boolean;
  // Also require the filename extension to match the file's type (see
  // FILE_EXTENSIONS_BY_MIME_TYPE) - e.g. a PDF named "cv.html" is rejected.
  matchExtension?: boolean;
};

// The one metadata shape every module stores for an uploaded file. Built
// only by toFileMetadata() - see FileUploadService.upload().
export type FileMetadata = {
  fileName: string;
  fileUrl: string;
  mediaType: MediaTypeEnum;
  mimeType: string;
  fileSize: number;
};

export type UploadResult = {
  key: string;
  url: string;
  mimeType: string;
  size: number;
};

export interface FileStorageProvider {
  upload(file: Express.Multer.File, folder: string): Promise<UploadResult>;
  uploadMany(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<UploadResult[]>;
  delete(key: string): Promise<void>;
  deleteMany(keys: string[]): Promise<void>;
  getUrl(key: string): Promise<string>;
  // Reverses getUrl() - turns a stored URL back into the key needed to delete it.
  keyFromUrl(url: string): string;
  // Whether the key is of a file stored in the folder (or a subfolder).
  isInFolder(key: string, folder: string): boolean;
}
