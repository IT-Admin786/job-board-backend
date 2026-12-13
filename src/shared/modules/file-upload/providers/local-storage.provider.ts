import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { extname, join, posix, resolve, sep } from 'path';
import { Injectable } from '@nestjs/common';

import { env } from '@/env';
import { FILE_UPLOAD_LOCAL_STATIC_PATH } from '@/shared/constants';
import { FileStorageProvider, UploadResult } from '@/shared/types';

@Injectable()
export class LocalStorageProvider implements FileStorageProvider {
  private readonly basePath = env.FILE_UPLOAD_LOCAL_PATH;
  private readonly urlPrefix = `${env.FILE_UPLOAD_LOCAL_BASE_URL.replace(/\/+$/, '')}${FILE_UPLOAD_LOCAL_STATIC_PATH}/`;

  constructor() {
    if (
      env.FILE_UPLOAD_LOCAL_PATH === '' ||
      env.FILE_UPLOAD_LOCAL_BASE_URL === ''
    ) {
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

    // The key uses the OS separator for filesystem calls; getUrl() turns it
    // into "/" for the URL.
    const key = join(folder, `${randomUUID()}${extname(file.originalname)}`);

    await writeFile(join(this.basePath, key), file.buffer);

    return {
      key,
      url: await this.getUrl(key),
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  uploadMany(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<UploadResult[]> {
    return Promise.all(files.map((file) => this.upload(file, folder)));
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(join(this.basePath, key));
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

  isInFolder(key: string, folder: string): boolean {
    // Resolved as delete() does, so a key with ".." can't reach outside.
    const target = resolve(this.basePath, key);
    const root = resolve(this.basePath, folder);

    return target.startsWith(`${root}${sep}`);
  }

  keyFromUrl(url: string): string {
    if (!url.startsWith(this.urlPrefix)) {
      throw new Error(`"${url}" is not a local storage URL`);
    }

    // A query or fragment doesn't change which file the url names.
    // Normalized as delete() resolves it, so a/./b.png and a/b.png are one
    // file.
    // Decoded as the static server does, so an encoded spelling names the
    // same file; a malformed encoding throws and is treated as unmanaged.
    return posix.normalize(
      decodeURIComponent(
        url.slice(this.urlPrefix.length).replace(/[?#].*$/, ''),
      ),
    );
  }
}
