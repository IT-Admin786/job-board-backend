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

export enum MediaTypeEnum {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  TEXT = 'text',
}

// A blog has at most one featured media; content media are ordered by
// display_order.
export enum BlogMediaRoleEnum {
  FEATURED = 'featured',
  CONTENT = 'content',
}

// Sort orders for blog listings; popular ranks by like count.
export enum BlogSortByEnum {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  POPULAR = 'popular',
}
