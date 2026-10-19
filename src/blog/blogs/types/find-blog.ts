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

export interface BlogListResponse extends ApiPaginationResponseDto<BlogListItem> {
  categoryCounts: BlogCategoryCount[];
}
