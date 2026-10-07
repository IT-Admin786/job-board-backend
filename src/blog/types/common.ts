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

// Statuses the admin blog listing can filter by, including archived blogs.
export enum BlogFilterStatusEnum {
  ALL = 'all',
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum BlogCommentStatusEnum {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum TagStatusEnum {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}
