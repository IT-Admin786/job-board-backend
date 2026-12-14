import { randomUUID } from 'crypto';
import { mkdir, realpath, unlink, writeFile } from 'fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  posix,
  relative,
  resolve,
  sep,
} from 'path';
import { Injectable } from '@nestjs/common';

import { env } from '@/env';
import {
  FILE_UPLOAD_LOCAL_STATIC_PATH,
  STORED_FILE_EXTENSION_BY_MIME_TYPE,
} from '@/shared/constants';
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
    // The name is generated and the extension picked from the MIME type, so
    // nothing from the user's filename reaches the path or the url.
    const extension = STORED_FILE_EXTENSION_BY_MIME_TYPE[file.mimetype] ?? '';
    const key = join(folder, `${randomUUID()}${extension}`);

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
      await unlink(await this.safePath(key));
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
    // Keys built on Windows hold "\\", which URLs must not. Each segment is
    // encoded, so a name can't add a separator or a traversal to the url.
    const path = key
      .split(/[\\/]/)
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    return Promise.resolve(`${this.urlPrefix}${path}`);
  }

  // The file a key names, checked independently of every caller: a key that
  // is absolute, holds a ".." segment or a NUL, or resolves - symlinks
  // followed - outside basePath is refused, never deleted.
  private async safePath(key: string): Promise<string> {
    const segments = key.split(/[\\/]/);

    if (
      key === '' ||
      key.includes('\0') ||
      isAbsolute(key) ||
      segments.includes('..')
    ) {
      throw new Error(`Refusing to delete unsafe storage key "${key}"`);
    }

    const root = await realpath(this.basePath);
    const target = resolve(root, key);
    // The folder is resolved through symlinks; the file itself is unlinked,
    // not followed, so a symlink file removes only the link.
    const folder = await realpath(dirname(target)).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') {
          return null;
        }
        throw error;
      },
    );

    if (folder === null) {
      return target;
    }

    if (!LocalStorageProvider.isInside(root, folder)) {
      throw new Error(
        `Refusing to delete storage key "${key}" outside storage`,
      );
    }

    return join(folder, basename(target));
  }

  private static isInside(root: string, path: string): boolean {
    const rel = relative(root, path);

    return (
      rel === '' ||
      (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
    );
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
    // A key leaving the storage folder names no stored file.
    const key = posix.normalize(
      decodeURIComponent(
        url.slice(this.urlPrefix.length).replace(/[?#].*$/, ''),
      ),
    );

    if (
      key.includes('\0') ||
      posix.isAbsolute(key) ||
      key === '..' ||
      key.startsWith('../')
    ) {
      throw new Error(`"${url}" names a path outside storage`);
    }

    return key;
  }
}
