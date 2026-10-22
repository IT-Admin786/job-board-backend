import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  VirtualColumn,
} from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import { BlogMediaEntity } from '@/blog/blog-media/entity';
import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { BlogCommentStatusEnum, BlogStatusEnum } from '@/blog/types';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { StringColumn, TextColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'blog', name: 'blogs' })
@Index('IDX_BLOGS_DELETED_AT', ['deletedAt'])
@Index('IDX_BLOGS_STATUS', ['status'])
@Index('IDX_BLOGS_AUTHOR_ID', ['authorId'])
@Index('IDX_BLOGS_JOB_CATEGORY_ID', ['jobCategoryId'])
@Index('UQ_BLOGS_SLUG', ['slug'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class BlogEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'blog_id' })
  blogId: string;

  @StringColumn({ name: 'title' })
  title: string;

  @StringColumn({ name: 'slug' })
  slug: string;

  @Column({ name: 'content', type: 'text' })
  content: string;

  @Column({ name: 'excerpt', type: 'text', nullable: true })
  excerpt: string | null;

  // Url of the featured media, kept in sync with the featured blog_media row
  // so listings can show it without joining media.
  @Column({ name: 'featured_image', type: 'text', nullable: true })
  featuredImage: string | null;

  @StringColumn({ name: 'meta_title', nullable: true })
  metaTitle: string | null;

  @TextColumn({ name: 'meta_description', nullable: true })
  metaDescription: string | null;

  @Column({ name: 'meta_keywords', type: 'text', nullable: true })
  metaKeywords: string | null;

  @UuidColumn({ name: 'author_id' })
  authorId: string;

  @UuidColumn({ name: 'job_category_id', nullable: true })
  jobCategoryId: string | null;

  @Column({ name: 'like_count', type: 'integer', default: 0 })
  likeCount: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BlogStatusEnum,
    default: BlogStatusEnum.DRAFT,
  })
  status: BlogStatusEnum;

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date | null;

  // Approved, non-deleted comments. Computed on read, not stored.
  @VirtualColumn({
    query: (alias) =>
      `SELECT COUNT(*)::int FROM "blog"."blog_comments" bc WHERE bc.blog_id = ${alias}.blog_id AND bc.status = '${BlogCommentStatusEnum.APPROVED}' AND bc.deleted_at IS NULL`,
  })
  commentCount: number;

  // Relations

  @ManyToOne(() => StaffEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'author_id' })
  author: StaffEntity;

  @ManyToOne(() => JobCategoryEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_category_id' })
  jobCategory: JobCategoryEntity | null;

  @OneToMany(() => BlogTagEntity, (blogTag) => blogTag.blog)
  blogTags: BlogTagEntity[];

  @OneToMany(() => BlogMediaEntity, (blogMedia) => blogMedia.blog)
  blogMedia: BlogMediaEntity[];
}
