import { BlogEntity } from '@/blog/blogs/entity';
import { ApiPaginationResponseDto } from '@/shared/dto';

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

export type BlogDetail = BlogListItem;

// The page of blogs sits in data next to the category counts, so data is an
// object rather than the usual array; total still counts blogs.
// The admin listing keeps data as the plain page of blogs and sends the job
// category counts next to it.
export interface BlogAdminListResponse extends ApiPaginationResponseDto<BlogEntity> {
  jobCategoryCounts: JobCategoryCount[];
}

export interface BlogListResponse extends Omit<
  ApiPaginationResponseDto<BlogListItem>,
  'data'
> {
  data: {
    blogs: BlogListItem[];
    categoryCounts: JobCategoryCount[];
  };
}
