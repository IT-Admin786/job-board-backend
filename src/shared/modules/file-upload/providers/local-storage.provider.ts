import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { access, mkdir, unlink, writeFile } from 'fs/promises';
import { join, relative, resolve } from 'path';
import { Injectable, NotFoundException } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_EXTENSION_BY_MIME_TYPE,
  FILE_UPLOAD_LOCAL_STATIC_PATH,
} from '@/shared/constants';
import {
  FileAccess,
  FileStorageProvider,
  StorageOptions,
  UploadResult,
} from '@/shared/types';

@Injectable()
export class LocalStorageProvider implements FileStorageProvider {
  private readonly basePath = env.FILE_UPLOAD_LOCAL_PATH;
  // Not mounted by useStaticAssets (main.ts), so nothing here has a URL.
  private readonly privateBasePath = env.FILE_UPLOAD_LOCAL_PRIVATE_PATH;
  private readonly urlPrefix = `${env.FILE_UPLOAD_LOCAL_BASE_URL.replace(/\/+$/, '')}${FILE_UPLOAD_LOCAL_STATIC_PATH}/`;

  constructor() {
    if (!env.FILE_UPLOAD_LOCAL_PATH || !env.FILE_UPLOAD_LOCAL_BASE_URL) {
      throw new Error(
        'FILE_UPLOAD_LOCAL_PATH, and FILE_UPLOAD_LOCAL_BASE_URL are required when FILE_UPLOAD_PROVIDER=local',
      );
    }

    // FILE_UPLOAD_LOCAL_PATH is served publicly (main.ts), so a private path
    // inside it would silently make every private file public.
    const fromPublic = relative(
      resolve(this.basePath),
      resolve(this.privateBasePath),
    );

    if (!fromPublic || !fromPublic.startsWith('..')) {
      throw new Error(
        'FILE_UPLOAD_LOCAL_PRIVATE_PATH must not be FILE_UPLOAD_LOCAL_PATH or inside it',
      );
    }
  }

  async upload(
    file: Express.Multer.File,
    folder: string,
    options: StorageOptions = {},
  ): Promise<UploadResult> {
    if (options.isPrivate) {
      // Owner-only permissions (instead of the umask default, usually
      // world-readable 0644/0755): candidate documents must not be readable
      // by other OS users or processes on the same host.
      const key = await this.write(this.privateBasePath, file, folder, {
        dirMode: 0o700,
        fileMode: 0o600,
      });

      return { key, url: '', mimeType: file.mimetype, size: file.size };
    }

    // The key uses the OS separator for filesystem calls; getUrl() turns it
    // into "/" for the URL.
    const key = await this.write(this.basePath, file, folder);

    return {
      key,
      url: await this.getUrl(key),
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async getFile(
    key: string,
    options: StorageOptions = {},
  ): Promise<FileAccess> {
    if (!options.isPrivate) {
      return { url: await this.getUrl(key) };
    }

    const path = join(this.privateBasePath, key);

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

  delete(key: string, options: StorageOptions = {}): Promise<void> {
    const basePath = options.isPrivate ? this.privateBasePath : this.basePath;

    return this.unlinkIfExists(join(basePath, key));
  }

  // Creates any missing folders (recursive mkdir is a no-op when they exist).
  private async write(
    basePath: string,
    file: Express.Multer.File,
    folder: string,
    modes: { dirMode?: number; fileMode?: number } = {},
  ): Promise<string> {
    await mkdir(join(basePath, folder), {
      recursive: true,
      mode: modes.dirMode,
    });

    // Extension from the validated mime type, never the client's filename.
    const extension = FILE_EXTENSION_BY_MIME_TYPE[file.mimetype] ?? '';
    const key = join(folder, `${randomUUID()}${extension}`);

    await writeFile(join(basePath, key), file.buffer, {
      mode: modes.fileMode,
    });

    return key;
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
