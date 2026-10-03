import { BlogCommentStatusEnum } from '@/blog/types';

export interface BlogCommentCreate {
  blogId: string;
  email: string;
  phone: string;
  comment: string;
  parentCommentId: string | null;
  status: BlogCommentStatusEnum;
  likeCount: number;
}
