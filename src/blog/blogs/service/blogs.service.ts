import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateBlogDto,
  FindBlogDto,
  FindBlogPublicDto,
  UpdateBlogDto,
} from '@/blog/blogs/dto';
import { BlogRepository } from '@/blog/blogs/repository';
import { BlogFindOne } from '@/blog/blogs/types';
import { BlogFilterStatusEnum, BlogStatusEnum } from '@/blog/types';
import { FileUploadService } from '@/shared/modules';
import { FileUploadFolderEnum } from '@/shared/types';

@Injectable()
export class BlogsService {
  constructor(
    private readonly blogRepository: BlogRepository,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: FindBlogDto) {
    const [blogs, total] = await this.blogRepository.findAll(dto);

    return { data: blogs, total };
  }

  // Public listings only ever show published blogs.
  async findAllPublic(dto: FindBlogPublicDto) {
    const [blogs, total] = await this.blogRepository.findAll({
      ...dto,
      status: BlogFilterStatusEnum.PUBLISHED,
    });

    return { data: blogs, total };
  }

  async findDetailById(blogId: string) {
    const blog = await this.blogRepository.findDetailById(blogId);

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  // Draft and archived blogs are reported as not found rather than
  // forbidden, so their existence isn't revealed publicly.
  async findPublishedDetailBySlug(slug: string) {
    const blog = await this.blogRepository.findDetailBySlug(
      slug,
      BlogStatusEnum.PUBLISHED,
    );

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  async findById(blogId: string) {
    const blog = await this.blogRepository.findById(blogId);

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  async findPublishedById(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status !== BlogStatusEnum.PUBLISHED) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  // authorId always comes from the authenticated staff member, never from
  // the request body.
  async create(
    authorId: string,
    dto: CreateBlogDto,
    featuredImage?: Express.Multer.File,
  ) {
    await this.checkExistingBlog({ slug: dto.slug });

    const featuredImageUrl = featuredImage
      ? (
          await this.fileUploadService.upload(
            featuredImage,
            FileUploadFolderEnum.BLOG_FEATURED_IMAGES,
          )
        ).url
      : undefined;

    const blog = await this.blogRepository.create({
      ...dto,
      authorId,
      featuredImage: featuredImageUrl,
      ...(dto.status === BlogStatusEnum.PUBLISHED && {
        publishedAt: new Date(),
      }),
    });

    return this.findDetailById(blog.blogId);
  }

  // The featured image is only replaced when a new file is sent; omitting
  // it keeps the current image. A replaced image is removed from storage.
  async update(
    blogId: string,
    dto: UpdateBlogDto,
    featuredImage?: Express.Multer.File,
  ) {
    const blog = await this.findById(blogId);

    if (dto.slug) {
      await this.checkExistingBlog({ slug: dto.slug }, blogId);
    }

    const featuredImageUrl = featuredImage
      ? (
          await this.fileUploadService.upload(
            featuredImage,
            FileUploadFolderEnum.BLOG_FEATURED_IMAGES,
          )
        ).url
      : undefined;

    // merge() overwrites blog.featuredImage, so keep the old url first.
    const previousFeaturedImage = blog.featuredImage;

    // publishedAt is only stamped on the transition into published, so
    // re-saving an already published blog keeps its original date.
    const isBeingPublished =
      dto.status === BlogStatusEnum.PUBLISHED &&
      blog.status !== BlogStatusEnum.PUBLISHED;

    await this.blogRepository.update(blog, {
      ...dto,
      ...(featuredImageUrl && { featuredImage: featuredImageUrl }),
      ...(isBeingPublished && { publishedAt: new Date() }),
    });

    if (featuredImageUrl && previousFeaturedImage) {
      await this.deleteFeaturedImage(previousFeaturedImage);
    }

    return this.findDetailById(blogId);
  }

  async publish(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status === BlogStatusEnum.PUBLISHED) {
      throw new ConflictException('Blog is already published');
    }

    await this.blogRepository.publish(blog);

    return this.findDetailById(blogId);
  }

  async archive(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status === BlogStatusEnum.ARCHIVED) {
      throw new ConflictException('Blog is already archived');
    }

    await this.blogRepository.archive(blog);

    return this.findDetailById(blogId);
  }

  // An unarchived blog goes back to draft so it isn't made public again
  // without an explicit publish.
  async unarchive(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status !== BlogStatusEnum.ARCHIVED) {
      throw new BadRequestException('Blog is not archived');
    }

    await this.blogRepository.unarchive(blog);

    return this.findDetailById(blogId);
  }

  async delete(blogId: string) {
    await this.findById(blogId);

    return this.blogRepository.delete(blogId);
  }

  async restore(blogId: string) {
    const blog = await this.blogRepository.findById(blogId, true);

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    // The slug is only unique among non-deleted blogs, so another blog may
    // have taken it while this one was deleted.
    await this.checkExistingBlog({ slug: blog.slug }, blogId);

    return this.blogRepository.restore(blogId);
  }

  // Likes are a plain counter: individual likes aren't stored, so there is
  // no per-user "already liked" check. These have no controller yet.
  async like(blogId: string) {
    await this.findPublishedById(blogId);

    await this.blogRepository.incrementLikeCount(blogId);
  }

  async unlike(blogId: string) {
    await this.findById(blogId);

    await this.blogRepository.decrementLikeCount(blogId);
  }

  // ====== Helper functions ======

  async checkExistingBlog(dto: BlogFindOne, ignoreId?: string) {
    const existingBlog = await this.blogRepository.findOne(dto, ignoreId);

    if (existingBlog !== null) {
      throw new ConflictException('Blog with same slug already exists');
    }
  }

  // Best effort: the blog is already saved, so a failed cleanup (e.g. an
  // old url that isn't from our storage provider) must not fail the update.
  private async deleteFeaturedImage(url: string) {
    try {
      await this.fileUploadService.delete(url);
    } catch (error) {
      console.log(
        `Failed to delete replaced blog featured image ${url}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
