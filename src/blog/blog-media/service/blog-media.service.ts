import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { BlogMediaRepository } from '@/blog/blog-media/repository';
import {
  BlogMediaChanges,
  BlogMediaInput,
  BlogMediaSync,
} from '@/blog/blog-media/types';
import { MediaService } from '@/blog/media/service';
import { BlogMediaRoleEnum, MediaTypeEnum } from '@/blog/types';
import { FileUploadFolderEnum } from '@/shared/types';

@Injectable()
export class BlogMediaService {
  constructor(
    private readonly blogMediaRepository: BlogMediaRepository,
    private readonly mediaService: MediaService,
  ) {}

  // Validates the media fields of a blog create (no blogId) or update
  // request against the blog's current media. An uploaded featuredImage
  // file is added to the media library last, so a rejected request leaves
  // no file behind.
  async resolveChanges(
    blogId: string | null,
    dto: BlogMediaInput,
    featuredImage?: Express.Multer.File,
  ): Promise<BlogMediaChanges> {
    const { featuredMediaId, contentMediaIds, removeFeaturedMedia } = dto;

    const featuredOptions = [
      featuredImage,
      featuredMediaId,
      removeFeaturedMedia,
    ].filter(Boolean);

    if (featuredOptions.length > 1) {
      throw new BadRequestException(
        'Send only one of featuredImage, featuredMediaId or removeFeaturedMedia',
      );
    }

    const currentBlogMedia = blogId
      ? await this.blogMediaRepository.findAllForBlog(blogId)
      : [];
    let currentFeaturedId: string | undefined;
    const existingContentIds: string[] = [];

    for (const { mediaId, mediaRole } of currentBlogMedia) {
      if (mediaRole === BlogMediaRoleEnum.FEATURED) {
        currentFeaturedId ??= mediaId;
      } else if (mediaRole === BlogMediaRoleEnum.CONTENT) {
        existingContentIds.push(mediaId);
      }
    }

    const finalContentIds = contentMediaIds ?? existingContentIds;

    // An uploaded featuredImage is new, so it can't clash with content media.
    const finalFeaturedId =
      featuredImage || removeFeaturedMedia
        ? undefined
        : (featuredMediaId ?? currentFeaturedId);

    if (finalFeaturedId && finalContentIds.includes(finalFeaturedId)) {
      throw new BadRequestException(
        'Featured media cannot also be content media of the blog',
      );
    }

    const requestedIds = [
      ...(featuredMediaId ? [featuredMediaId] : []),
      ...(contentMediaIds ?? []),
    ];
    const media = requestedIds.length
      ? await this.mediaService.findExistingByIds(requestedIds)
      : [];
    const featuredMedia = media.find(
      ({ mediaId }) => mediaId === featuredMediaId,
    );

    if (featuredMedia && featuredMedia.mediaType !== MediaTypeEnum.IMAGE) {
      throw new BadRequestException('Featured media must be an image');
    }

    const sync: BlogMediaSync = { contentMediaIds };

    if (featuredImage) {
      const uploadedMedia = await this.mediaService.upload(
        featuredImage,
        {},
        FileUploadFolderEnum.BLOG_FEATURED_IMAGES,
      );

      sync.featuredMediaId = uploadedMedia.mediaId;

      return { sync, featuredImageUrl: uploadedMedia.fileUrl };
    }

    if (featuredMedia && featuredMedia.mediaId !== currentFeaturedId) {
      sync.featuredMediaId = featuredMedia.mediaId;

      return { sync, featuredImageUrl: featuredMedia.fileUrl };
    }

    if (removeFeaturedMedia) {
      sync.featuredMediaId = null;

      return { sync, featuredImageUrl: null };
    }

    return { sync };
  }

  // Runs inside BlogRepository's transaction. The featured media is
  // replaced before content media are, so media can swap between the two
  // roles in one request.
  async sync(blogId: string, sync: BlogMediaSync, manager?: EntityManager) {
    const { featuredMediaId, contentMediaIds } = sync;

    if (featuredMediaId !== undefined) {
      await this.blogMediaRepository.deleteForBlog(
        blogId,
        BlogMediaRoleEnum.FEATURED,
        [],
        manager,
      );

      if (featuredMediaId) {
        await this.blogMediaRepository.upsertMany(
          [
            {
              blogId,
              mediaId: featuredMediaId,
              mediaRole: BlogMediaRoleEnum.FEATURED,
              displayOrder: 0,
            },
          ],
          manager,
        );
      }
    }

    if (contentMediaIds) {
      await this.blogMediaRepository.deleteForBlog(
        blogId,
        BlogMediaRoleEnum.CONTENT,
        contentMediaIds,
        manager,
      );

      if (contentMediaIds.length) {
        await this.blogMediaRepository.upsertMany(
          contentMediaIds.map((mediaId, displayOrder) => ({
            blogId,
            mediaId,
            mediaRole: BlogMediaRoleEnum.CONTENT,
            displayOrder,
          })),
          manager,
        );
      }
    }
  }
}
