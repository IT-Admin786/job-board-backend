import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { BlogMediaRepository } from '@/blog/blog-media/repository';
import {
  BlogMediaChanges,
  BlogMediaInput,
  BlogMediaSync,
} from '@/blog/blog-media/types';
import { MediaService } from '@/blog/media/service';
import { FileUploadService } from '@/shared/modules/file-upload';
import { FileUploadFolderEnum, MediaTypeEnum } from '@/shared/types';
import { hasValue } from '@/shared/utils';

@Injectable()
export class BlogMediaService {
  constructor(
    private readonly blogMediaRepository: BlogMediaRepository,
    private readonly mediaService: MediaService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  // Validates the media fields of a blog create (no blogId) or update
  // request. The featured image is stored as a url on the blog: an uploaded
  // featuredImage file is stored directly (not added to the media library),
  // and a featuredMediaId copies that image's url. The file is uploaded
  // last, so a rejected request leaves no file behind.
  async resolveChanges(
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

    const requestedIds = [
      ...(hasValue(featuredMediaId) ? [featuredMediaId] : []),
      ...(contentMediaIds ?? []),
    ];
    const media =
      requestedIds.length > 0
        ? await this.mediaService.findExistingByIds(requestedIds)
        : [];
    const featuredMedia = media.find(
      ({ mediaId }) => mediaId === featuredMediaId,
    );

    if (
      featuredMedia !== undefined &&
      featuredMedia.mediaType !== MediaTypeEnum.IMAGE
    ) {
      throw new BadRequestException('Featured media must be an image');
    }

    // null, like undefined, leaves the content media as they are; only []
    // clears them.
    const sync: BlogMediaSync = {
      contentMediaIds: contentMediaIds ?? undefined,
    };

    if (featuredImage !== undefined) {
      const { fileUrl } = await this.fileUploadService.upload(
        featuredImage,
        FileUploadFolderEnum.BLOG_FEATURED_IMAGES,
      );

      return { sync, featuredImageUrl: fileUrl };
    }

    if (featuredMedia !== undefined) {
      return { sync, featuredImageUrl: featuredMedia.fileUrl };
    }

    if (removeFeaturedMedia !== undefined && removeFeaturedMedia === true) {
      return { sync, featuredImageUrl: null };
    }

    return { sync };
  }

  // Runs inside BlogRepository's transaction.
  async sync(blogId: string, sync: BlogMediaSync, manager?: EntityManager) {
    const { contentMediaIds } = sync;

    if (contentMediaIds === undefined) {
      return;
    }

    await this.blogMediaRepository.deleteForBlog(
      blogId,
      contentMediaIds,
      manager,
    );

    if (contentMediaIds.length > 0) {
      await this.blogMediaRepository.upsertMany(
        contentMediaIds.map((mediaId) => ({ blogId, mediaId })),
        manager,
      );
    }
  }
}
