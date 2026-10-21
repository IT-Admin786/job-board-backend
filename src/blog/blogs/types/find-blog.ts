import { BlogEntity } from '@/blog/blogs/entity';
import { ApiPaginationResponseDto } from '@/shared/dto';

export interface BlogFindOne {
  slug: string;
}

export interface BlogCategoryCount {
  tagId: string;
  name: string;
  blogCount: number;
}

export type BlogListItem = Omit<BlogEntity, 'blogTags'> & {
  categories: Pick<BlogCategoryCount, 'tagId' | 'name'>[];
};

export type BlogDetail = BlogListItem;

// The page of blogs sits in data next to the category counts, so data is an
// object rather than the usual array; total still counts blogs.
export interface BlogListResponse extends Omit<
  ApiPaginationResponseDto<BlogListItem>,
  'data'
> {
  data: {
    blogs: BlogListItem[];
    categoryCounts: BlogCategoryCount[];
  };
}
