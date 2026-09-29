import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BaseEntity } from '@/shared/entity';

// Composite primary key (blog_comment_id, user_id), same shape as
// BlogLikeEntity — but unlike blog_likes, this keeps BaseEntity's
// timestamp/soft-delete columns: an unlike here is a soft delete, not a
// physical row removal (see BLOG COMMENT LIKES spec). A future re-like
// after an unlike must restore the existing row (set deleted_at back to
// null) rather than insert a new one, since the composite primary key
// would otherwise conflict with the still-present soft-deleted row.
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
