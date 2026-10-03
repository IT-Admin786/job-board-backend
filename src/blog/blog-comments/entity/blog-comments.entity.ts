import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BlogEntity } from '@/blog/blogs/entity';
import { BlogCommentStatusEnum } from '@/blog/types';
import {
  EmailColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'blog', name: 'blog_comments' })
@Index('IDX_BLOG_COMMENTS_DELETED_AT', ['deletedAt'])
@Index('IDX_BLOG_COMMENTS_BLOG_ID', ['blogId'])
@Index('IDX_BLOG_COMMENTS_PARENT_COMMENT_ID', ['parentCommentId'])
export class BlogCommentEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'blog_comment_id' })
  blogCommentId: string;

  @UuidColumn({ name: 'blog_id' })
  blogId: string;

  // The commenter's contact details are never shown publicly — select them
  // explicitly where they are needed.
  @EmailColumn({ name: 'email', select: false })
  email: string;

  @StringColumn({ name: 'phone', length: 30, select: false })
  phone: string;

  @UuidColumn({ name: 'parent_comment_id', nullable: true })
  parentCommentId: string | null;

  @TextColumn({ name: 'comment' })
  comment: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BlogCommentStatusEnum,
    default: BlogCommentStatusEnum.PENDING,
  })
  status: BlogCommentStatusEnum;

  @Column({ name: 'like_count', type: 'integer', default: 0 })
  likeCount: number;

  // Relations

  @ManyToOne(() => BlogEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_id' })
  blog: BlogEntity;

  @ManyToOne(() => BlogCommentEntity, (comment) => comment.replies, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parent_comment_id' })
  parentComment: BlogCommentEntity | null;

  @OneToMany(() => BlogCommentEntity, (comment) => comment.parentComment)
  replies: BlogCommentEntity[];
}
