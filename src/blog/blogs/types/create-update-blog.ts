import { CreateBlogDto } from '@/blog/blogs/dto';

export type BlogCreate = CreateBlogDto & {
  authorId: string;
  featuredImage?: string;
};

export type BlogUpdate = Partial<CreateBlogDto> & {
  featuredImage?: string;
};
