import { Readable } from 'stream';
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
  // Root of per-candidate private folders - see candidateFolder().
  CANDIDATES = 'candidates',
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
};

// The one metadata shape every module stores for an uploaded file. Built
// only by toFileMetadata() - see FileUploadService.uploadWithMetadata().
export type FileMetadata = {
  fileName: string;
  // Public URL, or for private files (isPrivate) the storage key - private
  // files have no URL and are read via getFile().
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

// isPrivate files are stored outside the public location and never get a
// public URL: their UploadResult.url is empty, callers keep UploadResult.key
// and read them back through getFile() after an ownership check.
export type StorageOptions = {
  isPrivate?: boolean;
};

export interface FileStorageProvider {
  upload(
    file: Express.Multer.File,
    folder: string,
    options?: StorageOptions,
  ): Promise<UploadResult>;
  uploadMany(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<UploadResult[]>;
  delete(key: string, options?: StorageOptions): Promise<void>;
  deleteMany(keys: string[]): Promise<void>;
  getUrl(key: string): Promise<string>;
  // Public files resolve to their URL; private ones to a stream (local) or a
  // short-lived signed URL (Cloudinary).
  getFile(key: string, options?: StorageOptions): Promise<FileAccess>;
  // Reverses getUrl() - turns a stored URL back into the key needed to delete it.
  keyFromUrl(url: string): string;
}

export type FileAccess = { stream: Readable } | { url: string };
