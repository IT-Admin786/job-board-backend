import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';

import { env } from '@/env';
import { cloudinaryResourceUrl, fileExtension } from '@/shared/constants/regex';
import { FileStorageProvider, UploadResult } from '@/shared/types';

type CloudinaryKey = {
  resourceType: string;
  publicId: string;
};

@Injectable()
export class CloudinaryStorageProvider implements FileStorageProvider {
  constructor() {
    if (
      (env.CLOUDINARY_CLOUD_NAME ?? '') === '' ||
      (env.CLOUDINARY_API_KEY ?? '') === '' ||
      (env.CLOUDINARY_API_SECRET ?? '') === ''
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
  ): Promise<UploadResult> {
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

  async delete(key: string): Promise<void> {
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

  isInFolder(key: string, folder: string): boolean {
    return this.parseKey(key).publicId.startsWith(`${folder}/`);
  }

  keyFromUrl(url: string): string {
    // Cloudinary URL shape: https://res.cloudinary.com/<cloud>/<resourceType>/upload/[v<version>/]<publicId>[.<ext>]
    // NOTE: stripping a trailing ".<ext>" is a heuristic - a public_id that
    // itself legitimately contains a dot will be parsed incorrectly. Cloudinary
    // doesn't return enough in the URL alone to fully disambiguate this.
    // Only urls of the configured cloud; another cloud's public_id would
    // name a different asset in ours.
    const parsed = URL.canParse(url) ? new URL(url) : null;
    const cloudPrefix = `/${env.CLOUDINARY_CLOUD_NAME ?? ''}/`;
    const match =
      parsed?.hostname === 'res.cloudinary.com' &&
      parsed.pathname.startsWith(cloudPrefix)
        ? // The delivery route must follow the cloud name directly.
          cloudinaryResourceUrl.exec(
            parsed.pathname.slice(cloudPrefix.length - 1),
          )
        : null;

    if (match === null) {
      throw new Error(`"${url}" is not a Cloudinary URL`);
    }

    const [, resourceType, pathWithPossibleExtension] = match;
    const publicId = pathWithPossibleExtension.replace(fileExtension, '');

    return this.buildKey({ resourceType, publicId });
  }

  private uploadBuffer(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto' },
        (error, result) => {
          if (error !== undefined || result === undefined) {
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
}
