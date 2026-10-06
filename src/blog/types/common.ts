export enum BlogStatusEnum {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

// Statuses an admin can set from the create/update form.
export const BLOG_SAVE_STATUSES = [
  BlogStatusEnum.DRAFT,
  BlogStatusEnum.PUBLISHED,
] as const;

export type BlogSaveStatus = (typeof BLOG_SAVE_STATUSES)[number];

export enum BlogCommentStatusEnum {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}
