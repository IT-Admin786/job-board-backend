import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { access, mkdir, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { Injectable, NotFoundException } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_EXTENSION_BY_MIME_TYPE,
  FILE_UPLOAD_LOCAL_STATIC_PATH,
} from '@/shared/constants';
import { FileAccess, FileStorageProvider, UploadResult } from '@/shared/types';

@Injectable()
export class LocalStorageProvider implements FileStorageProvider {
  private readonly basePath = env.FILE_UPLOAD_LOCAL_PATH;
  private readonly urlPrefix = `${env.FILE_UPLOAD_LOCAL_BASE_URL.replace(/\/+$/, '')}${FILE_UPLOAD_LOCAL_STATIC_PATH}/`;

  constructor() {
    if (!env.FILE_UPLOAD_LOCAL_PATH || !env.FILE_UPLOAD_LOCAL_BASE_URL) {
      throw new Error(
        'FILE_UPLOAD_LOCAL_PATH, and FILE_UPLOAD_LOCAL_BASE_URL are required when FILE_UPLOAD_PROVIDER=local',
      );
    }
  }

  async upload(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadResult> {
    // Creates any missing folders (recursive mkdir is a no-op when they exist).
    await mkdir(join(this.basePath, folder), { recursive: true });

    // Extension from the validated mime type, never the client's filename.
    // The key uses the OS separator for filesystem calls; getUrl() turns it
    // into "/" for the URL.
    const extension = FILE_EXTENSION_BY_MIME_TYPE[file.mimetype] ?? '';
    const key = join(folder, `${randomUUID()}${extension}`);

    await writeFile(join(this.basePath, key), file.buffer);

    return {
      key,
      url: await this.getUrl(key),
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  // Read from disk rather than over HTTP from our own /uploads route.
  async getFile(key: string): Promise<FileAccess> {
    const path = join(this.basePath, key);

    try {
      await access(path);
    } catch {
      throw new NotFoundException('File not found');
    }

    return { stream: createReadStream(path) };
  }

  uploadMany(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<UploadResult[]> {
    return Promise.all(files.map((file) => this.upload(file, folder)));
  }

  delete(key: string): Promise<void> {
    return this.unlinkIfExists(join(this.basePath, key));
  }

  private async unlinkIfExists(path: string): Promise<void> {
    try {
      await unlink(path);
    } catch (error) {
      // Deleting a file that's already gone is a no-op, not a failure -
      // callers shouldn't have to check existence before cleaning up.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async deleteMany(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.delete(key)));
  }

  async getUrl(key: string): Promise<string> {
    // Keys built on Windows hold "\\", which URLs must not.
    return Promise.resolve(`${this.urlPrefix}${key.replace(/\\/g, '/')}`);
  }

  keyFromUrl(url: string): string {
    if (!url.startsWith(this.urlPrefix)) {
      throw new Error(`"${url}" is not a local storage URL`);
    }

    return url.slice(this.urlPrefix.length);
  }
}
