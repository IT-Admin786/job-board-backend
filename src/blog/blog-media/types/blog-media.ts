import { BlogMediaRoleEnum } from '@/blog/types';

export interface BlogMediaCreate {
  blogId: string;
  mediaId: string;
  mediaRole: BlogMediaRoleEnum;
  displayOrder: number;
}

// The media fields of a blog create/update request.
export interface BlogMediaInput {
  featuredMediaId?: string;
  contentMediaIds?: string[];
  removeFeaturedMedia?: boolean;
}

// What changes on save. undefined leaves that part of the blog's media as
// it is; a null featuredMediaId removes the featured media.
export interface BlogMediaSync {
  featuredMediaId?: string | null;
  contentMediaIds?: string[];
}

export interface BlogMediaChanges {
  sync: BlogMediaSync;
  // New value for blogs.featured_image, undefined when it doesn't change.
  featuredImageUrl?: string | null;
}
