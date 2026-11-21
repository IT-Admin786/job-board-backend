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
  // Root of per-candidate folders - see candidateFolder().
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
  // For reading a file's contents: a stream (local) or its URL (Cloudinary).
  getFile(key: string): Promise<FileAccess>;
  // Reverses getUrl() - turns a stored URL back into the key needed to delete it.
  keyFromUrl(url: string): string;
}

export type FileAccess = { stream: Readable } | { url: string };
