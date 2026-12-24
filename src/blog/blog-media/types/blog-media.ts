export interface BlogMediaCreate {
  blogId: string;
  mediaId: string;
}

// The media fields of a blog create/update request. contentMediaIds can be
// null at runtime: UpdateBlogDto is a PartialType, whose IsOptional() lets
// null through validation.
export interface BlogMediaInput {
  featuredMediaId?: string;
  contentMediaIds?: string[] | null;
  removeFeaturedMedia?: boolean;
}

// What changes on save. An undefined contentMediaIds leaves the blog's
// content media as they are.
export interface BlogMediaSync {
  contentMediaIds?: string[];
}

export interface BlogMediaChanges {
  sync: BlogMediaSync;
  // New value for blogs.featured_image, undefined when it doesn't change.
  featuredImageUrl?: string | null;
}
