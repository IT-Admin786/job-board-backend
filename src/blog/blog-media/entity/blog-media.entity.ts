import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BlogEntity } from '@/blog/blogs/entity';
import { MediaEntity } from '@/blog/media/entity';
import { BlogMediaRoleEnum } from '@/blog/types';
import { UuidColumn } from '@/shared/decorators';

// Junction between blogs and media. Rows are removed outright when media is
// unassigned, so there is no deleted_at.
@Entity({ schema: 'blog', name: 'blog_media' })
@Index('UQ_BLOG_MEDIA_BLOG_ID_MEDIA_ID', ['blogId', 'mediaId'], {
  unique: true,
})
@Index('UQ_BLOG_MEDIA_BLOG_ID_FEATURED', ['blogId'], {
  unique: true,
  where: `"media_role" = '${BlogMediaRoleEnum.FEATURED}'`,
})
@Index('IDX_BLOG_MEDIA_MEDIA_ID', ['mediaId'])
@Check('CHK_BLOG_MEDIA_DISPLAY_ORDER', `"display_order" >= 0`)
export class BlogMediaEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'blog_media_id' })
  blogMediaId: string;

  @UuidColumn({ name: 'blog_id' })
  blogId: string;

  @UuidColumn({ name: 'media_id' })
  mediaId: string;

  @Column({
    name: 'media_role',
    type: 'enum',
    enum: BlogMediaRoleEnum,
    default: BlogMediaRoleEnum.CONTENT,
  })
  mediaRole: BlogMediaRoleEnum;

  @Column({ name: 'display_order', type: 'integer', default: 0 })
  displayOrder: number;

  @CreateDateColumn({ name: 'created_at', select: false })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', nullable: true, select: false })
  updatedAt: Date | null;

  // Relations

  @ManyToOne(() => BlogEntity, (blog) => blog.blogMedia, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_id' })
  blog: BlogEntity;

  // Media assigned to a blog can't be removed from under it — it is only
  // ever soft-deleted, and only once unassigned everywhere.
  @ManyToOne(() => MediaEntity, (media) => media.blogMedia, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'media_id' })
  media: MediaEntity;
}
