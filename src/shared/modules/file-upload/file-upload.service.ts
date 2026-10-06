import { Inject, Injectable } from '@nestjs/common';

import { FILE_STORAGE_PROVIDER } from '@/shared/constants';
import type {
  FileStorageProvider,
  FileUploadFolderEnum,
  UploadResult,
} from '@/shared/types';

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
}
