import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_STORAGE_PROVIDER,
  PRIVATE_FILE_READ_TIMEOUT_MS,
} from '@/shared/constants';
import type {
  FileAccess,
  FileMetadata,
  FileStorageProvider,
  FileUploadFolderEnum,
  StorageOptions,
  UploadResult,
} from '@/shared/types';
import { toFileMetadata } from '@/shared/utils';

@Injectable()
export class FileUploadService {
  constructor(
    @Inject(FILE_STORAGE_PROVIDER)
    private readonly provider: FileStorageProvider,
  ) {}

  // folder may be nested (see candidateFolder); providers create it as needed.
  upload(
    file: Express.Multer.File,
    folder: FileUploadFolderEnum | string,
    options?: StorageOptions,
  ): Promise<UploadResult> {
    return this.provider.upload(file, folder, options);
  }

  // Upload + the standard metadata to persist (see FileMetadata). Private
  // files have no URL, so their fileUrl is the storage key.
  async uploadWithMetadata(
    file: Express.Multer.File,
    folder: FileUploadFolderEnum | string,
    options: StorageOptions = {},
  ): Promise<FileMetadata> {
    const result = await this.provider.upload(file, folder, options);

    return toFileMetadata(
      file,
      result,
      options.isPrivate ? result.key : undefined,
    );
  }

  uploadMany(
    files: Express.Multer.File[],
    folder: FileUploadFolderEnum,
  ): Promise<UploadResult[]> {
    return this.provider.uploadMany(files, folder);
  }

  // Public files are stored by URL, private ones by key (see FileMetadata).
  delete(fileUrl: string, options: StorageOptions = {}): Promise<void> {
    const key = options.isPrivate ? fileUrl : this.provider.keyFromUrl(fileUrl);

    return this.provider.delete(key, options);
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

  getFile(key: string, options?: StorageOptions): Promise<FileAccess> {
    return this.provider.getFile(key, options);
  }

  // Whole private file in memory - for copying it elsewhere (e.g. a profile
  // resume attached to a job application). Local files are streamed;
  // Cloudinary files are fetched through their short-lived signed URL, with
  // a timeout. Reading stops as soon as maxSize is exceeded.
  async readPrivateFile(
    key: string,
    maxSize: number = env.FILE_UPLOAD_MAX_SIZE,
  ): Promise<Buffer> {
    const access = await this.provider.getFile(key, { isPrivate: true });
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
        throw new BadRequestException(
          'This document is larger than the maximum allowed upload size',
        );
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
      throw new BadRequestException(
        'This document is larger than the maximum allowed upload size',
      );
    }

    return Readable.fromWeb(response.body as WebReadableStream);
  }
}
