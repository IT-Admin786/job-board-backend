import { InjectQueue } from '@nestjs/bullmq';
import {
  ConflictException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { EntityManager } from 'typeorm';

import { ProfileImageCleanupEntity } from '@/auth/profile-image-cleanups/entity';
import { ProfileImageCleanupRepository } from '@/auth/profile-image-cleanups/repository';
import {
  PROFILE_IMAGE_CLEANUP_BATCH,
  PROFILE_IMAGE_CLEANUP_JOB,
  PROFILE_IMAGE_CLEANUP_LEASE_MS,
  PROFILE_IMAGE_CLEANUP_MAX_RETRY_MS,
  PROFILE_IMAGE_CLEANUP_QUEUE,
  PROFILE_IMAGE_CLEANUP_RETRY_MS,
  PROFILE_IMAGE_CLEANUP_SWEEP_MS,
} from '@/shared/constants';
import { FileUploadService } from '@/shared/modules/file-upload';
import {
  FileUploadFolderEnum,
  ProfileImageCleanupStatusEnum,
} from '@/shared/types';
import { candidateFolder } from '@/shared/utils';

// Removes profile images no contact uses any more, through a table of
// pending cleanups (an outbox):
// - A contact's update records its displaced image in its own transaction,
//   so the cleanup commits or rolls back with it. Only an image in that
//   contact's profile image folder is recorded, with the contact as owner.
//   An image recorded earlier and kept because another contact used it is
//   made due again, still under its first owner, when a contact stops using
//   it.
// - The worker claims due cleanups under row locks, checks under them that
//   no contact uses the file (comparing file keys, so another spelling of
//   the url still counts), and marks them deleting. Assigning a url locks its
//   cleanup first (reserveForAssignment()), so it waits for the claim, then
//   sees it is being deleted and is refused; or it keeps the image, and the
//   claim waits for it and sees it used.
// - Files are deleted after that transaction, with no lock held. A failed
//   deletion is retried later; deleting a file already gone succeeds, so a
//   repeated attempt is harmless. The row is kept once the file is gone, so
//   the url can't be assigned again.
@Injectable()
export class ProfileImageCleanupsService implements OnModuleInit {
  private readonly logger = new Logger(ProfileImageCleanupsService.name);

  constructor(
    private readonly repository: ProfileImageCleanupRepository,
    private readonly fileUploadService: FileUploadService,
    @InjectQueue(PROFILE_IMAGE_CLEANUP_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        PROFILE_IMAGE_CLEANUP_JOB,
        { every: PROFILE_IMAGE_CLEANUP_SWEEP_MS },
        { name: PROFILE_IMAGE_CLEANUP_JOB },
      );
    } catch (error) {
      this.logger.error('Could not schedule profile image cleanups', error);
    }
  }

  // In the transaction that stopped contactId using imageUrl.
  async recordDisplaced(
    manager: EntityManager,
    imageUrl: string,
    contactId: string,
  ) {
    const fileKey = this.fileUploadService.fileKey(imageUrl);

    if (fileKey === null) {
      return;
    }

    if (this.isOwnedBy(imageUrl, contactId)) {
      await this.repository.enqueue(manager, {
        fileKey,
        fileUrl: imageUrl,
        ownerContactId: contactId,
      });
    } else {
      await this.repository.requeueRetained(manager, fileKey);
    }
  }

  // For images whose state is unknown (a commit that may not have happened),
  // in a transaction of its own: the worker checks whether they're used.
  async recordUncertain(imageUrls: string[], contactId: string) {
    await this.repository.transaction(async (manager) => {
      for (const imageUrl of imageUrls) {
        await this.recordDisplaced(manager, imageUrl, contactId);
      }
    });
  }

  // In the transaction that sets imageUrl on a contact, before it does: the
  // image is kept, or the assignment refused while it is being deleted.
  async reserveForAssignment(manager: EntityManager, imageUrl: string) {
    const fileKey = this.fileUploadService.fileKey(imageUrl);

    if (fileKey === null) {
      return;
    }

    const cleanup = await this.repository.findForUpdate(manager, fileKey);

    if (cleanup === null) {
      return;
    }

    if (
      cleanup.status === ProfileImageCleanupStatusEnum.DELETING ||
      cleanup.status === ProfileImageCleanupStatusEnum.DELETED
    ) {
      throw new ConflictException('This image was deleted; upload it again');
    }

    await this.repository.markRetained(manager, cleanup.cleanupId);
  }

  // Asks the worker to run now; the scheduled run picks it up otherwise.
  async trigger() {
    try {
      await this.queue.add(
        PROFILE_IMAGE_CLEANUP_JOB,
        {},
        { jobId: PROFILE_IMAGE_CLEANUP_JOB },
      );
    } catch (error) {
      this.logger.error('Could not queue profile image cleanups', error);
    }
  }

  // One worker run: claims due cleanups, then deletes their files.
  async processDue(limit = PROFILE_IMAGE_CLEANUP_BATCH) {
    const claimed = await this.repository.transaction(async (manager) => {
      const due = await this.repository.lockDue(manager, limit);
      const toDelete: ProfileImageCleanupEntity[] = [];

      for (const cleanup of due) {
        if (await this.isUsed(manager, cleanup)) {
          await this.repository.markRetained(manager, cleanup.cleanupId);
        } else if (!this.isOwnedBy(cleanup.fileUrl, cleanup.ownerContactId)) {
          // Never recorded so; deleted without touching the file.
          await this.repository.delete(manager, cleanup.cleanupId);
        } else {
          await this.repository.markDeleting(
            manager,
            cleanup.cleanupId,
            PROFILE_IMAGE_CLEANUP_LEASE_MS,
          );
          toDelete.push(cleanup);
        }
      }

      return toDelete;
    });

    for (const cleanup of claimed) {
      await this.deleteFile(cleanup);
    }

    return claimed.length;
  }

  private async deleteFile({
    cleanupId,
    fileUrl,
    attempts,
  }: ProfileImageCleanupEntity) {
    try {
      await this.fileUploadService.delete(fileUrl);
      await this.repository.complete(cleanupId);
    } catch (error) {
      const retryMs = Math.min(
        PROFILE_IMAGE_CLEANUP_RETRY_MS * 2 ** attempts,
        PROFILE_IMAGE_CLEANUP_MAX_RETRY_MS,
      );
      this.logger.error(`Could not remove file ${fileUrl}`, error);
      await this.repository.fail(
        cleanupId,
        error instanceof Error ? error.message : String(error),
        retryMs,
      );
    }
  }

  // Whether a contact has the file as its profile image, by any spelling of
  // its url. The database narrows to urls whose decoded text contains the
  // file's name; the keys decide.
  private async isUsed(
    manager: EntityManager,
    { fileKey }: ProfileImageCleanupEntity,
  ) {
    const name = fileKey.slice(
      Math.max(fileKey.lastIndexOf('/'), fileKey.lastIndexOf(':')) + 1,
    );
    const urls = await this.repository.findProfileUrlsContaining(manager, name);

    return urls.some((url) => this.fileUploadService.fileKey(url) === fileKey);
  }

  // Only a file in the contact's own profile image folder is theirs.
  private isOwnedBy(imageUrl: string, contactId: string) {
    return this.fileUploadService.isInFolder(
      imageUrl,
      candidateFolder(contactId, FileUploadFolderEnum.PROFILE_IMAGES),
    );
  }
}
