import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';

import { env } from '@/env';
import { PRIVATE_FILE_URL_TTL_SECONDS } from '@/shared/constants';
import { cloudinaryResourceUrl, fileExtension } from '@/shared/constants/regex';
import {
  FileAccess,
  FileStorageProvider,
  StorageOptions,
  UploadResult,
} from '@/shared/types';

type CloudinaryKey = {
  resourceType: string;
  publicId: string;
};

type CloudinaryPrivateKey = CloudinaryKey & {
  format: string;
};

// 'authenticated' assets have no public delivery URL - they can only be
// fetched through a signed URL generated with the API secret.
const PRIVATE_DELIVERY_TYPE = 'authenticated';

@Injectable()
export class CloudinaryStorageProvider implements FileStorageProvider {
  constructor() {
    if (
      !env.CLOUDINARY_CLOUD_NAME ||
      !env.CLOUDINARY_API_KEY ||
      !env.CLOUDINARY_API_SECRET
    ) {
      throw new Error(
        'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required when FILE_UPLOAD_PROVIDER=cloudinary',
      );
    }

    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
  }

  async upload(
    file: Express.Multer.File,
    folder: string,
    options: StorageOptions = {},
  ): Promise<UploadResult> {
    if (options.isPrivate) {
      const response = await this.uploadBuffer(
        file,
        folder,
        PRIVATE_DELIVERY_TYPE,
      );

      return {
        key: this.buildPrivateKey({
          resourceType: response.resource_type,
          // raw files keep their extension in public_id and have no format.
          format: response.format ?? '',
          publicId: response.public_id,
        }),
        url: '',
        mimeType: file.mimetype,
        size: file.size,
      };
    }

    const response = await this.uploadBuffer(file, folder);

    return {
      key: this.buildKey({
        resourceType: response.resource_type,
        publicId: response.public_id,
      }),
      url: response.secure_url,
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

  async getFile(
    key: string,
    options: StorageOptions = {},
  ): Promise<FileAccess> {
    if (!options.isPrivate) {
      return { url: await this.getUrl(key) };
    }

    const { resourceType, format, publicId } = this.parsePrivateKey(key);

    const url = cloudinary.utils.private_download_url(publicId, format, {
      resource_type: resourceType,
      type: PRIVATE_DELIVERY_TYPE,
      expires_at: Math.floor(Date.now() / 1000) + PRIVATE_FILE_URL_TTL_SECONDS,
      attachment: true,
    });

    return { url };
  }

  async delete(key: string, options: StorageOptions = {}): Promise<void> {
    if (options.isPrivate) {
      const { resourceType, publicId } = this.parsePrivateKey(key);

      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type: PRIVATE_DELIVERY_TYPE,
      });
      return;
    }

    const { resourceType, publicId } = this.parseKey(key);

    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  }

  async deleteMany(keys: string[]): Promise<void> {
    // Cloudinary's bulk-delete API takes one resource_type per call, so group
    // keys by resource_type instead of destroying them one at a time.
    const publicIdsByResourceType = new Map<string, string[]>();

    for (const key of keys) {
      const { resourceType, publicId } = this.parseKey(key);
      const publicIds = publicIdsByResourceType.get(resourceType) ?? [];

      publicIds.push(publicId);
      publicIdsByResourceType.set(resourceType, publicIds);
    }

    await Promise.all(
      Array.from(publicIdsByResourceType.entries()).map(
        ([resourceType, publicIds]) =>
          cloudinary.api.delete_resources(publicIds, {
            resource_type: resourceType,
          }),
      ),
    );
  }

  getUrl(key: string): Promise<string> {
    const { resourceType, publicId } = this.parseKey(key);

    return Promise.resolve(
      cloudinary.url(publicId, { resource_type: resourceType, secure: true }),
    );
  }

  keyFromUrl(url: string): string {
    // Cloudinary URL shape: https://res.cloudinary.com/<cloud>/<resourceType>/upload/[v<version>/]<publicId>[.<ext>]
    // NOTE: stripping a trailing ".<ext>" is a heuristic - a public_id that
    // itself legitimately contains a dot will be parsed incorrectly. Cloudinary
    // doesn't return enough in the URL alone to fully disambiguate this.
    const match = cloudinaryResourceUrl.exec(url);

    if (!match) {
      throw new Error(`"${url}" is not a Cloudinary URL`);
    }

    const [, resourceType, pathWithPossibleExtension] = match;
    const publicId = pathWithPossibleExtension.replace(fileExtension, '');

    return this.buildKey({ resourceType, publicId });
  }

  private uploadBuffer(
    file: Express.Multer.File,
    folder: string,
    type: 'upload' | typeof PRIVATE_DELIVERY_TYPE = 'upload',
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto', type },
        (error, result) => {
          if (error || !result) {
            const defaultErrorMessage =
              typeof error === 'string' ? error : 'Cloudinary upload failed';
            const defaultError = new Error(defaultErrorMessage);

            reject(error instanceof Error ? error : defaultError);
            return;
          }

          resolve(result);
        },
      );

      uploadStream.end(file.buffer);
    });
  }

  // Cloudinary requires resource_type ('image' | 'video' | 'raw') for delete calls,
  // but our interface only exposes a `key: string`. Encoding it into the key keeps
  // the interface unchanged - callers still treat `key` as an opaque string, only
  // this provider ever parses it.
  private buildKey({ resourceType, publicId }: CloudinaryKey): string {
    return `${resourceType}:${publicId}`;
  }

  private parseKey(key: string): CloudinaryKey {
    const separatorIndex = key.indexOf(':');

    if (separatorIndex === -1) {
      throw new Error(`"${key}" is not a Cloudinary key`);
    }

    return {
      resourceType: key.slice(0, separatorIndex),
      publicId: key.slice(separatorIndex + 1),
    };
  }

  // Private keys also carry the format, which private_download_url needs
  // separately from public_id: "<resourceType>:<format>:<publicId>".
  private buildPrivateKey({
    resourceType,
    format,
    publicId,
  }: CloudinaryPrivateKey): string {
    return `${resourceType}:${format}:${publicId}`;
  }

  private parsePrivateKey(key: string): CloudinaryPrivateKey {
    const [resourceType, format, ...publicIdParts] = key.split(':');
    const publicId = publicIdParts.join(':');

    if (!resourceType || !publicId) {
      throw new Error(`"${key}" is not a private Cloudinary key`);
    }

    return { resourceType, format, publicId };
  }
}
