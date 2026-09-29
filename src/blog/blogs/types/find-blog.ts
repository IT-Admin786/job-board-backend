import { BlogStatusEnum } from '@/blog/types';

export interface BlogFindOne {
  slug: string;
}

export interface BlogFindAllOptions {
  search?: string;
  status?: BlogStatusEnum;
  page?: number;
  limit?: number;
}
