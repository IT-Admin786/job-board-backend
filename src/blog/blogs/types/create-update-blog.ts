import { EntityManager } from 'typeorm';

import { CreateBlogDto } from '@/blog/blogs/dto';

// The blog's own columns; media ids are saved to blog_media instead.
type BlogColumns = Omit<CreateBlogDto, 'featuredMediaId' | 'contentMediaIds'>;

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
