import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import {
  DateColumn,
  EnumColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { ProfileImageCleanupStatusEnum } from '@/shared/types';

// A profile image to delete once no contact uses it (see
// ProfileImageCleanupsService). owner_contact_id is the contact whose
// profile image folder holds the file: only a file in that folder is ever
// deleted, whoever used it last.
@Entity({ schema: 'auth', name: 'profile_image_cleanups' })
@Index('UQ_PROFILE_IMAGE_CLEANUPS_FILE_KEY', ['fileKey'], { unique: true })
@Index('IDX_PROFILE_IMAGE_CLEANUPS_DUE', ['status', 'nextAttemptAt'])
export class ProfileImageCleanupEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'cleanup_id',
    primaryKeyConstraintName: 'PK_PROFILE_IMAGE_CLEANUPS',
  })
  cleanupId: string;

  // The storage's own identity of the file (FileUploadService.fileKey()).
  @TextColumn({ name: 'file_key' })
  fileKey: string;

  @TextColumn({ name: 'file_url' })
  fileUrl: string;

  @UuidColumn({ name: 'owner_contact_id' })
  ownerContactId: string;

  @EnumColumn({
    name: 'status',
    enum: ProfileImageCleanupStatusEnum,
    default: ProfileImageCleanupStatusEnum.PENDING,
  })
  status: ProfileImageCleanupStatusEnum;

  @Column({ name: 'attempts', type: 'integer', default: 0 })
  attempts: number;

  @DateColumn({ name: 'next_attempt_at', default: () => 'now()' })
  nextAttemptAt: Date;

  @TextColumn({ name: 'last_error', nullable: true })
  lastError: string | null;
}
