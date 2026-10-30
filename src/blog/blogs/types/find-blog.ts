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

export interface FindAllBlogsOptions {
  // Attach each blog's active categories (tags).
  withActiveCategories?: boolean;
  // Only return blogs whose job category exists and isn't soft-deleted.
  onlyWithJobCategory?: boolean;
}
