export interface BlogCommentCreate {
  blogId: string;
  userId: string;
  comment: string;
  parentCommentId: string | null;
}
