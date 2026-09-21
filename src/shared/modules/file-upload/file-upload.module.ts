import { Global, Module, Type } from '@nestjs/common';

import { env } from '@/env';
import { FILE_STORAGE_PROVIDER } from '@/shared/constants';
import { FileStorageProvider, FileUploadProviderEnum } from '@/shared/types';
import { FileUploadService } from './file-upload.service';
import { CloudinaryStorageProvider, LocalStorageProvider } from './providers';

// Single source of truth for every registered provider. TypeScript enforces
// that every FileUploadProviderEnum value has an entry here.
const storageProviders: Record<
  FileUploadProviderEnum,
  Type<FileStorageProvider>
> = {
  [FileUploadProviderEnum.LOCAL]: LocalStorageProvider,
  [FileUploadProviderEnum.CLOUDINARY]: CloudinaryStorageProvider,
};

@Global()
@Module({
  providers: [
    {
      provide: FILE_STORAGE_PROVIDER,
      useClass: storageProviders[env.FILE_UPLOAD_PROVIDER],
    },
    FileUploadService,
  ],
  exports: [FileUploadService],
})
export class FileUploadModule {}
