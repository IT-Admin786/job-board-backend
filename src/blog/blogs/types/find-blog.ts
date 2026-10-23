import { BlogEntity } from '@/blog/blogs/entity';

export interface BlogFindOne {
  slug: string;
}

export interface BlogCategory {
  tagId: string;
  name: string;
}

export interface JobCategoryCount {
  jobCategoryId: string;
  name: string;
  blogCount: number;
}

export type BlogListItem = Omit<BlogEntity, 'blogTags'> & {
  categories: BlogCategory[];
};

export type BlogDetail = Omit<BlogEntity, 'blogTags'> & {
  tags: BlogCategory[];
};
