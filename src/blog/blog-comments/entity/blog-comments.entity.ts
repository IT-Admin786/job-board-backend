import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogCommentStatusEnum } from '@/blog/types';
import { UuidColumn } from '@/shared/decorators';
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

  @UuidColumn({ name: 'user_id' })
  userId: string;

  @UuidColumn({ name: 'parent_comment_id', nullable: true })
  parentCommentId: string | null;

  @Column({ name: 'comment', type: 'text' })
  comment: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BlogCommentStatusEnum,
    default: BlogCommentStatusEnum.ACTIVE,
  })
  status: BlogCommentStatusEnum;

  // Relations

  @ManyToOne(() => BlogEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_id' })
  blog: BlogEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user: ContactEntity;

  @ManyToOne(() => BlogCommentEntity, (comment) => comment.replies, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parent_comment_id' })
  parentComment: BlogCommentEntity | null;

  @OneToMany(() => BlogCommentEntity, (comment) => comment.parentComment)
  replies: BlogCommentEntity[];
}
