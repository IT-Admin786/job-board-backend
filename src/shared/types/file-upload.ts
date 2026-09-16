export enum FileUploadProviderEnum {
  LOCAL = 'local',
  CLOUDINARY = 'cloudinary',
}

export type UploadOptions = {
  mimeTypes?: string[];
  maxSize?: number;
};

export type UploadResult = {
  key: string;
  url: string;
  mimeType: string;
  size: number;
};

export interface FileStorageProvider {
  upload(file: Express.Multer.File, folder: string): Promise<UploadResult>;
  uploadMany(
    files: Express.Multer.File[],
    folder: string,
  ): Promise<UploadResult[]>;
  delete(key: string): Promise<void>;
  deleteMany(keys: string[]): Promise<void>;
  getUrl(key: string): Promise<string>;
  // Reverses getUrl() - turns a stored URL back into the key needed to delete it.
  keyFromUrl(url: string): string;
}
