import { BlogEntity } from '@/blog/blogs/entity';

export type BlogWithCounts = BlogEntity & {
  likeCount: number;
  commentCount: number;
};
