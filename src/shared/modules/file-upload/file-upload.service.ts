import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { Inject, Injectable } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_STORAGE_PROVIDER,
  PRIVATE_FILE_READ_TIMEOUT_MS,
} from '@/shared/constants';
import type {
  FileMetadata,
  FileStorageProvider,
  FileUploadFolderEnum,
  PrivateFileAccess,
  UploadResult,
} from '@/shared/types';
import { toFileMetadata } from '@/shared/utils';
import { PrivateFileTooLargeError } from './file-upload.errors';

@Injectable()
export class FileUploadService {
  constructor(
    @Inject(FILE_STORAGE_PROVIDER)
    private readonly provider: FileStorageProvider,
  ) {}

  upload(
    file: Express.Multer.File,
    folder: FileUploadFolderEnum,
  ): Promise<UploadResult> {
    return this.provider.upload(file, folder);
  }

  // Upload + the standard metadata to persist (see FileMetadata).
  async uploadWithMetadata(
    file: Express.Multer.File,
    folder: FileUploadFolderEnum,
  ): Promise<FileMetadata> {
    return toFileMetadata(file, await this.provider.upload(file, folder));
  }

  uploadMany(
    files: Express.Multer.File[],
    folder: FileUploadFolderEnum,
  ): Promise<UploadResult[]> {
    return this.provider.uploadMany(files, folder);
  }

  delete(url: string): Promise<void> {
    const key = this.provider.keyFromUrl(url);
    return this.provider.delete(key);
  }

  deleteMany(urls: string[]): Promise<void> {
    const keys = [];

    for (const url of urls) {
      keys.push(this.provider.keyFromUrl(url));
    }

    return this.provider.deleteMany(keys);
  }

  getUrl(key: string): Promise<string> {
    return this.provider.getUrl(key);
  }

  // Private files have no public URL: the returned fileUrl is the storage
  // key, read back only through getPrivateFile() after an ownership check.
  // folder may be nested (see candidateFolder); providers create it as needed.
  async uploadPrivateWithMetadata(
    file: Express.Multer.File,
    folder: string,
  ): Promise<FileMetadata> {
    const result = await this.provider.uploadPrivate(file, folder);

    return toFileMetadata(file, result, result.key);
  }

  getPrivateFile(key: string): Promise<PrivateFileAccess> {
    return this.provider.getPrivateFile(key);
  }

  deletePrivate(key: string): Promise<void> {
    return this.provider.deletePrivate(key);
  }

  // Whole private file in memory - for copying it elsewhere (e.g. a profile
  // resume attached to a job application). Local files are streamed;
  // Cloudinary files are fetched through their short-lived signed URL, with
  // a timeout. Reading stops as soon as maxSize is exceeded.
  async readPrivateFile(
    key: string,
    maxSize: number = env.FILE_UPLOAD_MAX_SIZE,
  ): Promise<Buffer> {
    const access = await this.provider.getPrivateFile(key);
    const stream =
      'url' in access
        ? await this.fetchPrivateFile(key, access.url, maxSize)
        : access.stream;

    const chunks: Buffer[] = [];
    let size = 0;

    for await (const chunk of stream) {
      const buffer = Buffer.from(chunk as Buffer);

      size += buffer.length;

      if (size > maxSize) {
        stream.destroy();
        throw new PrivateFileTooLargeError(key, maxSize);
      }

      chunks.push(buffer);
    }

    return Buffer.concat(chunks);
  }

  private async fetchPrivateFile(
    key: string,
    url: string,
    maxSize: number,
  ): Promise<Readable> {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(PRIVATE_FILE_READ_TIMEOUT_MS),
    });

    if (!response.ok || !response.body) {
      throw new Error(
        `Private file "${key}" could not be read (HTTP ${response.status})`,
      );
    }

    if (Number(response.headers.get('content-length')) > maxSize) {
      await response.body.cancel();
      throw new PrivateFileTooLargeError(key, maxSize);
    }

    return Readable.fromWeb(response.body as WebReadableStream);
  }
}
