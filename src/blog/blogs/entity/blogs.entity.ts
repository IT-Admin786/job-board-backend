import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  VirtualColumn,
} from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import { BlogCommentStatusEnum, BlogStatusEnum } from '@/blog/types';
import { StringColumn, TextColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'blog', name: 'blogs' })
@Index('IDX_BLOGS_DELETED_AT', ['deletedAt'])
@Index('IDX_BLOGS_STATUS', ['status'])
@Index('IDX_BLOGS_AUTHOR_ID', ['authorId'])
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

  @Column({
    name: 'status',
    type: 'enum',
    enum: BlogStatusEnum,
    default: BlogStatusEnum.DRAFT,
  })
  status: BlogStatusEnum;

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date | null;

  // Computed counts, not stored columns. select: false keeps them out of
  // every other blog query; list/detail queries add them explicitly.
  @VirtualColumn({
    type: 'int',
    select: false,
    query: (alias) =>
      `SELECT COUNT(*) FROM "blog"."blog_likes" "bl" WHERE "bl"."blog_id" = ${alias}."blog_id"`,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  likeCount: number;

  @VirtualColumn({
    type: 'int',
    select: false,
    query: (alias) =>
      `SELECT COUNT(*) FROM "blog"."blog_comments" "bc" WHERE "bc"."blog_id" = ${alias}."blog_id" AND "bc"."status" = '${BlogCommentStatusEnum.ACTIVE}' AND "bc"."deleted_at" IS NULL`,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  commentCount: number;

  // Relations

  @ManyToOne(() => StaffEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'author_id' })
  author: StaffEntity;
}
