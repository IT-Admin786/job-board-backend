import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BlogEntity } from '@/blog/blogs/entity';
import { TagEntity } from '@/blog/tags/entity';
import { UuidColumn } from '@/shared/decorators';

// Junction between blogs and tags. Rows are removed outright when a tag is
// unassigned, so there is no updated_at/deleted_at.
@Entity({ schema: 'blog', name: 'blog_tags' })
@Index('UQ_BLOG_TAGS_BLOG_ID_TAG_ID', ['blogId', 'tagId'], { unique: true })
@Index('IDX_BLOG_TAGS_TAG_ID', ['tagId'])
export class BlogTagEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'blog_tag_id' })
  blogTagId: string;

  @UuidColumn({ name: 'blog_id' })
  blogId: string;

  @UuidColumn({ name: 'tag_id' })
  tagId: string;

  @CreateDateColumn({ name: 'created_at', select: false })
  createdAt: Date;

  // Relations

  @ManyToOne(() => BlogEntity, (blog) => blog.blogTags, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_id' })
  blog: BlogEntity;

  // Tags assigned to a blog can't be removed from under it — they are only
  // ever soft-deleted, and only once unassigned everywhere.
  @ManyToOne(() => TagEntity, (tag) => tag.blogTags, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'tag_id' })
  tag: TagEntity;
}
