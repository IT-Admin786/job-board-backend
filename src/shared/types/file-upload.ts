import { Readable } from 'stream';
import { Type } from '@nestjs/common';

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

// Media category of a stored file, derived from its mime type.
export enum MediaTypeEnum {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  TEXT = 'text',
}

// The one metadata shape every module stores for an uploaded file. Built
// only by toFileMetadata() - see FileUploadService.uploadWithMetadata().
export type FileMetadata = {
  fileName: string;
  // Public URL, or for private files (uploadPrivateWithMetadata) the storage
  // key - private files have no URL and are read via getPrivateFile().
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
  // Private files are never reachable through a public URL - they're stored
  // outside the public location and only read back through getPrivateFile().
  // Their UploadResult.url is empty; callers keep UploadResult.key instead.
  uploadPrivate(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadResult>;
  getPrivateFile(key: string): Promise<PrivateFileAccess>;
  deletePrivate(key: string): Promise<void>;
}

// How a private file is handed to its owner: streamed by the API (local
// storage) or through a short-lived signed URL (Cloudinary).
export type PrivateFileAccess = { stream: Readable } | { url: string };
