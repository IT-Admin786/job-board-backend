import {
  Check,
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BlogMediaEntity } from '@/blog/blog-media/entity';
import { NameColumn, StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { MediaTypeEnum } from '@/shared/types';

// Reusable image/video metadata. The file itself lives in the configured
// storage provider; only its url is stored here.
@Entity({ schema: 'blog', name: 'media' })
@Index('IDX_MEDIA_DELETED_AT', ['deletedAt'])
@Index('UQ_MEDIA_FILE_URL', ['fileUrl'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Check('CHK_MEDIA_FILE_SIZE', `"file_size" >= 0`)
export class MediaEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'media_id' })
  mediaId: string;

  // Original filename for uploads, the stored filename for migrated
  // featured images — display only, never used as a filesystem path.
  @NameColumn({ name: 'file_name', length: 255 })
  fileName: string;

  // URL returned by FileUploadService — never derived from user input.
  @Column({ name: 'file_url', type: 'text' })
  fileUrl: string;

  @Column({ name: 'media_type', type: 'enum', enum: MediaTypeEnum })
  mediaType: MediaTypeEnum;

  // Null only for featured images migrated from blogs.featured_image.
  @StringColumn({ name: 'mime_type', nullable: true })
  mimeType: string | null;

  // Bytes. Null only for featured images migrated from blogs.featured_image.
  @Column({ name: 'file_size', type: 'integer', nullable: true })
  fileSize: number | null;

  @StringColumn({ name: 'alt_text', nullable: true })
  altText: string | null;

  // Relations

  @OneToMany(() => BlogMediaEntity, (blogMedia) => blogMedia.media)
  blogMedia: BlogMediaEntity[];
}
