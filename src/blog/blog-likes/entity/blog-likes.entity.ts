import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BlogEntity } from '@/blog/blogs/entity';

// Deliberately does not extend BaseEntity: a like is just the (blog, user)
// pair — the composite primary key is what prevents duplicate likes, and an
// unlike physically deletes the row, so there are no timestamp or
// soft-delete columns.
@Entity({ schema: 'blog', name: 'blog_likes' })
// blog_id lookups are already served by the composite primary key's
// leading column; this covers "which blogs has this user liked".
@Index('IDX_BLOG_LIKES_USER_ID', ['userId'])
export class BlogLikeEntity {
  @PrimaryColumn('uuid', { name: 'blog_id' })
  blogId: string;

  @PrimaryColumn('uuid', { name: 'user_id' })
  userId: string;

  // Relations

  @ManyToOne(() => BlogEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'blog_id' })
  blog: BlogEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: ContactEntity;
}
