import { Inject, Injectable } from '@nestjs/common';

import { FILE_STORAGE_PROVIDER } from '@/shared/constants';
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

  // Whether the url is of a file this storage holds in the folder. Any other
  // url, such as an external one, is not.
  isInFolder(fileUrl: string, folder: string): boolean {
    try {
      return this.provider.isInFolder(
        this.provider.keyFromUrl(fileUrl),
        folder,
      );
    } catch {
      return false;
    }
  }

  // Whether both urls name the same stored file, e.g. one with a query
  // suffix. Urls this storage can't read are compared as they are.
  isSameFile(firstUrl: string, secondUrl: string): boolean {
    if (firstUrl === secondUrl) {
      return true;
    }

    try {
      return (
        this.provider.keyFromUrl(firstUrl) ===
        this.provider.keyFromUrl(secondUrl)
      );
    } catch {
      return false;
    }
  }

  getUrl(key: string): Promise<string> {
    return this.provider.getUrl(key);
  }
}
