import { CreateBlogDto } from '@/blog/blogs/dto';

export type BlogCreate = CreateBlogDto & {
  authorId: string;
};

export type BlogUpdate = Partial<CreateBlogDto>;
