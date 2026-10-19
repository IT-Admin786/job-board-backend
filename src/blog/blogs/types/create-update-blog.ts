import { EntityManager } from 'typeorm';

import { CreateBlogDto } from '@/blog/blogs/dto';

// The blog's own columns; media ids are saved to blog_media and tag ids to
// blog_tags instead.
type BlogColumns = Omit<
  CreateBlogDto,
  'featuredMediaId' | 'contentMediaIds' | 'tagIds'
>;

export type BlogCreate = BlogColumns & {
  authorId: string;
  featuredImage?: string | null;
  publishedAt?: Date;
};

export type BlogUpdate = Partial<BlogColumns> & {
  featuredImage?: string | null;
  publishedAt?: Date;
};

export type SaveBlogMediaCallback = (
  manager: EntityManager,
  blogId: string,
) => Promise<void>;
