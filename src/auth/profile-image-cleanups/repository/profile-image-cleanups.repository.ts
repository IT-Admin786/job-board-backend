import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { ProfileImageCleanupEntity } from '@/auth/profile-image-cleanups/entity';
import { ProfileImageCleanupStatusEnum } from '@/shared/types';

const { PENDING, RETAINED, DELETING, DELETED } = ProfileImageCleanupStatusEnum;

export type ProfileImageCleanupCreate = Pick<
  ProfileImageCleanupEntity,
  'fileKey' | 'fileUrl' | 'ownerContactId'
>;

@Injectable()
export class ProfileImageCleanupRepository {
  constructor(
    @InjectRepository(ProfileImageCleanupEntity, 'postgres')
    private readonly repository: Repository<ProfileImageCleanupEntity>,
  ) {}

  transaction<T>(work: (manager: EntityManager) => Promise<T>) {
    return this.repository.manager.transaction(work);
  }

  // Due now, or again. A file being deleted, or already gone, keeps its row
  // as it is. One statement.
  async enqueue(
    manager: EntityManager,
    { fileKey, fileUrl, ownerContactId }: ProfileImageCleanupCreate,
  ) {
    await manager.query(
      `INSERT INTO "auth"."profile_image_cleanups" AS cleanup
        ("file_key", "file_url", "owner_contact_id")
      VALUES ($1, $2, $3)
      ON CONFLICT ("file_key") DO UPDATE SET
        "status" = CASE WHEN cleanup.status IN ('${DELETING}', '${DELETED}') THEN cleanup.status ELSE '${PENDING}' END,
        "next_attempt_at" = CASE WHEN cleanup.status IN ('${DELETING}', '${DELETED}') THEN cleanup.next_attempt_at ELSE now() END,
        "updated_at" = now()`,
      [fileKey, fileUrl, ownerContactId],
    );
  }

  // A kept image whose user stopped using it is due again, under the owner
  // recorded when it was kept. Nothing for an image never recorded.
  async requeueRetained(manager: EntityManager, fileKey: string) {
    await manager.update(
      ProfileImageCleanupEntity,
      { fileKey, status: RETAINED },
      { status: PENDING, nextAttemptAt: () => 'now()' },
    );
  }

  // The image's cleanup, row-locked until the transaction ends. The worker
  // claims a cleanup under the same lock, so of a claim and an assignment
  // one runs entirely first.
  findForUpdate(manager: EntityManager, fileKey: string) {
    return manager.findOne(ProfileImageCleanupEntity, {
      select: { cleanupId: true, status: true },
      where: { fileKey },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async markRetained(manager: EntityManager, cleanupId: string) {
    await manager.update(
      ProfileImageCleanupEntity,
      { cleanupId },
      { status: RETAINED, lastError: null },
    );
  }

  // Cleanups due now, row-locked; ones another worker holds are skipped.
  // A deleting row is due once its lease ended (a crashed attempt).
  lockDue(manager: EntityManager, limit: number) {
    return manager
      .getRepository(ProfileImageCleanupEntity)
      .createQueryBuilder('cleanup')
      .where('cleanup.status IN (:...due)', { due: [PENDING, DELETING] })
      .andWhere('cleanup.nextAttemptAt <= now()')
      .orderBy('cleanup.nextAttemptAt', 'ASC')
      .limit(limit)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked')
      .getMany();
  }

  // The profile urls of every contact - soft-deleted ones too, since a
  // restore brings their image back - that contain the text once
  // percent-decoded (auth.try_url_decode()). A coarse filter: the caller
  // compares the file keys.
  async findProfileUrlsContaining(manager: EntityManager, text: string) {
    const rows: { profile_url: string }[] = await manager.query(
      `SELECT "profile_url" FROM "auth"."contacts"
        WHERE strpos("auth"."try_url_decode"("profile_url"), $1) > 0`,
      [text],
    );

    return rows.map(({ profile_url }) => profile_url);
  }

  // Claimed until the lease ends: no assignment of the image meanwhile.
  async markDeleting(
    manager: EntityManager,
    cleanupId: string,
    leaseMs: number,
  ) {
    await manager.query(
      `UPDATE "auth"."profile_image_cleanups"
        SET "status" = '${DELETING}', "attempts" = "attempts" + 1,
          "next_attempt_at" = now() + make_interval(secs => $2::double precision / 1000),
          "updated_at" = now()
        WHERE "cleanup_id" = $1`,
      [cleanupId, leaseMs],
    );
  }

  async delete(manager: EntityManager, cleanupId: string) {
    await manager.delete(ProfileImageCleanupEntity, { cleanupId });
  }

  // The file is gone. The row stays, so its url can't be assigned again.
  async complete(cleanupId: string) {
    await this.repository.update(
      { cleanupId, status: DELETING },
      { status: DELETED, lastError: null },
    );
  }

  // Pending again after the delay, with the reason.
  async fail(cleanupId: string, lastError: string, retryMs: number) {
    await this.repository.query(
      `UPDATE "auth"."profile_image_cleanups"
        SET "status" = '${PENDING}', "last_error" = $2,
          "next_attempt_at" = now() + make_interval(secs => $3::double precision / 1000),
          "updated_at" = now()
        WHERE "cleanup_id" = $1 AND "status" = '${DELETING}'`,
      [cleanupId, lastError, retryMs],
    );
  }
}
