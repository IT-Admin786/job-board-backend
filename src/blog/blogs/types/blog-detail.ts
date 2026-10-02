import { BlogEntity } from '@/blog/blogs/entity';

export type BlogWithCounts = BlogEntity & {
  commentCount: number;
};
