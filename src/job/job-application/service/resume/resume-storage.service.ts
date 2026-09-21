import { Injectable, Logger } from '@nestjs/common';

import { env } from '@/env';
import { StoredResumeFile } from '@/job/job-application/types';
import {
  CloudinaryStorageProvider,
  LocalStorageProvider,
} from '@/shared/modules/file-upload/providers';

const RESUME_STORAGE_FOLDER = 'resumes';

/**
 * Stores uploaded resumes in Cloudinary when it's configured for this
 * environment (see CloudinaryStorageProvider — same integration every other
 * Cloudinary-backed upload in this app uses, not a second one), falling back
 * to LocalStorageProvider — the same shared local-disk provider used
 * elsewhere in this app — when it isn't. The fallback only applies when
 * Cloudinary is unconfigured: if it IS configured but the upload call
 * itself fails, that error propagates rather than silently degrading to
 * local disk — a configured-but-failing provider is a real incident, not an
 * optional one (matching how CloudinaryStorageProvider/LocalStorageProvider
 * already behave elsewhere in this app: a chosen provider is required, not
 * best-effort).
 *
 * Both providers generate the stored filename themselves (a random UUID +
 * the file's extension) — never derived from the full `originalname` — so
 * path traversal via a crafted filename is not possible. The original
 * filename is preserved separately (JobAttachmentEntity.name) purely for
 * display.
 */
@Injectable()
export class ResumeStorageService {
  private readonly logger = new Logger(ResumeStorageService.name);

  // Constructed lazily, only when Cloudinary is actually configured —
  // CloudinaryStorageProvider's constructor throws otherwise, and this
  // service must keep working in local dev without Cloudinary env vars.
  private readonly cloudinary = this.isCloudinaryConfigured()
    ? new CloudinaryStorageProvider()
    : null;

  constructor(private readonly local: LocalStorageProvider) {}

  async save(file: Express.Multer.File): Promise<StoredResumeFile> {
    const provider = this.cloudinary ?? this.local;
    const result = await provider.upload(file, RESUME_STORAGE_FOLDER);

    return { storageKey: result.url };
  }

  private isCloudinaryConfigured(): boolean {
    const configured = Boolean(
      env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET,
    );

    if (configured) {
      this.logger.log('Resume storage: using Cloudinary.');
    } else {
      this.logger.log(
        'Resume storage: Cloudinary not configured, using local disk.',
      );
    }

    return configured;
  }
}
