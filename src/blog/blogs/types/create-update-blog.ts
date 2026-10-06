import { CreateBlogDto } from '@/blog/blogs/dto';

export type BlogCreate = CreateBlogDto & {
  authorId: string;
  featuredImage?: string;
  publishedAt?: Date;
};

export type BlogUpdate = Partial<CreateBlogDto> & {
  featuredImage?: string;
  publishedAt?: Date;
};
