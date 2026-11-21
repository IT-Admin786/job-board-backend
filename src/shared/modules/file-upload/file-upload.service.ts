import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_READ_TIMEOUT_MS,
  FILE_STORAGE_PROVIDER,
} from '@/shared/constants';
import type {
  FileMetadata,
  FileStorageProvider,
  FileUploadFolderEnum,
  UploadResult,
} from '@/shared/types';
import { toFileMetadata } from '@/shared/utils';

@Injectable()
export class FileUploadService {
  constructor(
    @Inject(FILE_STORAGE_PROVIDER)
    private readonly provider: FileStorageProvider,
  ) {}

  // Returns the standard metadata to persist (see FileMetadata). folder may
  // be nested (see candidateFolder); providers create it as needed.
  async upload(
    file: Express.Multer.File,
    folder: FileUploadFolderEnum | string,
  ): Promise<FileMetadata> {
    const result = await this.provider.upload(file, folder);

    return toFileMetadata(file, result);
  }

  uploadMany(
    files: Express.Multer.File[],
    folder: FileUploadFolderEnum,
  ): Promise<UploadResult[]> {
    return this.provider.uploadMany(files, folder);
  }

  delete(fileUrl: string): Promise<void> {
    return this.provider.delete(this.provider.keyFromUrl(fileUrl));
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

  // Whole stored file in memory, fetched from its public URL with a timeout -
  // only for parsing a profile resume. Reading stops as soon as maxSize is
  // exceeded.
  async readFile(
    fileUrl: string,
    maxSize: number = env.FILE_UPLOAD_MAX_SIZE,
  ): Promise<Buffer> {
    const stream = await this.fetchFile(
      await this.provider.getUrl(this.provider.keyFromUrl(fileUrl)),
      maxSize,
    );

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

  private async fetchFile(url: string, maxSize: number): Promise<Readable> {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FILE_READ_TIMEOUT_MS),
    });

    if (!response.ok || !response.body) {
      throw new Error(
        `File "${url}" could not be read (HTTP ${response.status})`,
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
