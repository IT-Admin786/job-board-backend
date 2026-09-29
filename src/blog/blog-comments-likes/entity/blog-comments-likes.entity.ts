import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'blog', name: 'blog_comments_likes' })
@Index('IDX_BLOG_COMMENTS_LIKES_USER_ID', ['userId'])
export class BlogCommentLikeEntity extends BaseEntity {
  @PrimaryColumn('uuid', { name: 'blog_comment_id' })
  blogCommentId: string;

  @PrimaryColumn('uuid', { name: 'user_id' })
  userId: string;

  // Relations

  @ManyToOne(() => BlogCommentEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_comment_id' })
  blogComment: BlogCommentEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: ContactEntity;
}
