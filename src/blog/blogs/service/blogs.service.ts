import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { BlogMediaService } from '@/blog/blog-media/service';
import { BlogTagEntity } from '@/blog/blog-tags/entity';
import {
  CreateBlogDto,
  FindBlogDto,
  FindBlogPublicDto,
  UpdateBlogDto,
} from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogRepository } from '@/blog/blogs/repository';
import { BlogFindOne } from '@/blog/blogs/types';
import { TagsService } from '@/blog/tags/service';
import { BlogFilterStatusEnum, BlogStatusEnum } from '@/blog/types';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobsService } from '@/job/jobs/service';
import { BlogRevalidationService } from './blog-revalidation.service';

@Injectable()
export class BlogsService {
  constructor(
    private readonly blogRepository: BlogRepository,
    private readonly blogMediaService: BlogMediaService,
    private readonly blogRevalidationService: BlogRevalidationService,
    private readonly tagsService: TagsService,
    private readonly jobCategoriesService: JobCategoriesService,
    private readonly jobsService: JobsService,
  ) {}

  async findAll(dto: FindBlogDto) {
    const [[blogs, total], jobCategoryCounts] = await Promise.all([
      this.blogRepository.findAll(dto),
      this.blogRepository.countByJobCategory(dto),
    ]);

    return {
      data: blogs.map((blog) => this.omitMissingJobCategory(blog)),
      total,
      jobCategoryCounts,
    };
  }

  // Public listings only ever show published blogs and active categories.
  // The page of blogs and the per-job-category blog counts are fetched in
  // parallel, and blogTags is flattened into a plain categories list.
  async findAllPublic(dto: FindBlogPublicDto) {
    const filters = { ...dto, status: BlogFilterStatusEnum.PUBLISHED };

    const [[blogs, total], jobCategoryCounts] = await Promise.all([
      this.blogRepository.findAll(filters, true),
      this.blogRepository.countByJobCategory(filters),
    ]);

    const blogsWithCategories = blogs.map(({ blogTags, ...blog }) => ({
      ...blog,
      categories: this.toTags(blogTags),
    }));

    return { blogs: blogsWithCategories, jobCategoryCounts, total };
  }

  async findDetailById(blogId: string) {
    const blog = await this.blogRepository.findDetailById(blogId);

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    return blog;
  }

  // Draft and archived blogs are reported as not found rather than
  // forbidden, so their existence isn't revealed publicly. Only active tags
  // are attached, along with the latest jobs of the blog's job category.
  async findPublishedDetailBySlug(slug: string) {
    const blog = await this.blogRepository.findDetailBySlug(
      slug,
      BlogStatusEnum.PUBLISHED,
      true,
    );

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    const latestJobs = await this.jobsService.findLatestByJobCategory(
      blog.jobCategoryId,
    );

    return { ...blog, latestJobs };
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
  // the request body. An uploaded featuredImage file is stored and its url
  // saved on the blog.
  async create(
    authorId: string,
    dto: CreateBlogDto,
    featuredImage?: Express.Multer.File,
  ) {
    const { featuredMediaId, contentMediaIds, tagIds, ...blogDto } = dto;

    await this.checkExistingBlog({ slug: dto.slug });
    await this.checkAssignableTags(null, tagIds);
    await this.checkAssignableJobCategory(null, dto.jobCategoryId);

    const { sync, featuredImageUrl } =
      await this.blogMediaService.resolveChanges(
        { featuredMediaId, contentMediaIds },
        featuredImage,
      );

    const blog = await this.blogRepository.create(
      {
        ...blogDto,
        authorId,
        featuredImage: featuredImageUrl,
        ...(dto.status === BlogStatusEnum.PUBLISHED && {
          publishedAt: new Date(),
        }),
      },
      async (manager, blogId) => {
        await this.blogMediaService.sync(blogId, sync, manager);

        if (tagIds) {
          await this.blogRepository.replaceTags(manager, blogId, tagIds);
        }
      },
    );

    this.blogRevalidationService.revalidate(blog.slug);

    return this.findDetailById(blog.blogId);
  }

  // The featured image is only replaced when a new file or featuredMediaId
  // is sent, and content media only when contentMediaIds is sent; omitting
  // them keeps the current ones. Media taken off a blog stay in the media
  // library and in storage, since other blogs may use them.
  async update(
    blogId: string,
    dto: UpdateBlogDto,
    featuredImage?: Express.Multer.File,
  ) {
    const {
      featuredMediaId,
      removeFeaturedMedia,
      clearTags,
      clearContentMedia,
      tagIds: requestedTagIds,
      contentMediaIds: requestedContentMediaIds,
      ...blogDto
    } = dto;
    // multipart/form-data can't carry an empty list, so the clear flags
    // stand in for one.
    const tagIds = this.resolveClearFlag('tagIds', requestedTagIds, clearTags);
    const contentMediaIds = this.resolveClearFlag(
      'contentMediaIds',
      requestedContentMediaIds,
      clearContentMedia,
    );

    const blog = await this.findById(blogId);
    // The update merges into this entity, so keep the slug the portal may
    // still have cached.
    const previousSlug = blog.slug;

    if (dto.slug) {
      await this.checkExistingBlog({ slug: dto.slug }, blogId);
    }

    await this.checkAssignableTags(blogId, tagIds);
    await this.checkAssignableJobCategory(
      blog.jobCategoryId,
      dto.jobCategoryId,
    );

    const { sync, featuredImageUrl } =
      await this.blogMediaService.resolveChanges(
        { featuredMediaId, contentMediaIds, removeFeaturedMedia },
        featuredImage,
      );

    // publishedAt is only stamped on the transition into published, so
    // re-saving an already published blog keeps its original date.
    const isBeingPublished =
      dto.status === BlogStatusEnum.PUBLISHED &&
      blog.status !== BlogStatusEnum.PUBLISHED;

    await this.blogRepository.update(
      blog,
      {
        ...blogDto,
        ...(featuredImageUrl !== undefined && {
          featuredImage: featuredImageUrl,
        }),
        ...(isBeingPublished && { publishedAt: new Date() }),
      },
      async (manager) => {
        await this.blogMediaService.sync(blogId, sync, manager);

        if (tagIds) {
          await this.blogRepository.replaceTags(manager, blogId, tagIds);
        }
      },
    );

    this.blogRevalidationService.revalidate(previousSlug, blog.slug);

    return this.findDetailById(blogId);
  }

  async publish(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status === BlogStatusEnum.PUBLISHED) {
      throw new ConflictException('Blog is already published');
    }

    await this.blogRepository.publish(blog);
    this.blogRevalidationService.revalidate(blog.slug);

    return this.findDetailById(blogId);
  }

  async archive(blogId: string) {
    const blog = await this.findById(blogId);

    if (blog.status === BlogStatusEnum.ARCHIVED) {
      throw new ConflictException('Blog is already archived');
    }

    await this.blogRepository.archive(blog);
    this.blogRevalidationService.revalidate(blog.slug);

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
    this.blogRevalidationService.revalidate(blog.slug);

    return this.findDetailById(blogId);
  }

  async delete(blogId: string) {
    const blog = await this.findById(blogId);

    const result = await this.blogRepository.delete(blogId);
    this.blogRevalidationService.revalidate(blog.slug);

    return result;
  }

  async restore(blogId: string) {
    const blog = await this.blogRepository.findById(blogId, true);

    if (!blog) {
      throw new NotFoundException('Blog not found');
    }

    // The slug is only unique among non-deleted blogs, so another blog may
    // have taken it while this one was deleted.
    await this.checkExistingBlog({ slug: blog.slug }, blogId);

    const result = await this.blogRepository.restore(blogId);
    this.blogRevalidationService.revalidate(blog.slug);

    return result;
  }

  // Likes are a plain counter: individual likes aren't stored, so there is
  // no per-user "already liked" check.
  async like(blogId: string) {
    const blog = await this.findPublishedById(blogId);

    await this.blogRepository.incrementLikeCount(blogId);
    this.blogRevalidationService.revalidate(blog.slug);
  }

  async unlike(blogId: string) {
    const blog = await this.findById(blogId);

    await this.blogRepository.decrementLikeCount(blogId);
    this.blogRevalidationService.revalidate(blog.slug);
  }

  // ====== Helper functions ======

  // The left join leaves jobCategory null when the blog has no category (or
  // it no longer resolves); drop the key instead of returning null.
  omitMissingJobCategory(blog: BlogEntity) {
    if (blog.jobCategory?.jobCategoryId) {
      return blog;
    }

    const { jobCategory: _jobCategory, ...blogWithoutJobCategory } = blog;

    return blogWithoutJobCategory;
  }

  // Tags filtered out by the join's status condition come back as null.
  private toTags(blogTags: BlogTagEntity[]) {
    return blogTags
      .filter((blogTag) => blogTag.tag)
      .map(({ tag }) => ({ tagId: tag.tagId, name: tag.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // A clear flag turns the list into an empty one; sending it together with
  // a non-empty list is ambiguous and rejected.
  private resolveClearFlag(field: string, ids?: string[], clear?: boolean) {
    if (!clear) {
      return ids;
    }

    if (ids?.length) {
      throw new BadRequestException(
        `Send either ${field} or its clear flag, not both`,
      );
    }

    return [];
  }

  // Newly added categories must exist and be active. Ones the blog already
  // has may stay even if they were deactivated since.
  async checkAssignableTags(blogId: string | null, tagIds?: string[]) {
    if (!tagIds?.length) {
      return;
    }

    const currentTagIds = blogId
      ? new Set(await this.blogRepository.findTagIds(blogId))
      : new Set<string>();
    const newTagIds = tagIds.filter((tagId) => !currentTagIds.has(tagId));

    if (newTagIds.length) {
      await this.tagsService.findActiveByIds(newTagIds);
    }
  }

  // A newly assigned job category must exist and be active. The blog's
  // current one may stay even if it was deactivated since.
  async checkAssignableJobCategory(
    currentJobCategoryId: string | null,
    jobCategoryId?: string,
  ) {
    if (!jobCategoryId || jobCategoryId === currentJobCategoryId) {
      return;
    }

    const jobCategory = await this.jobCategoriesService.findById(jobCategoryId);

    if (jobCategory.deactivatedAt) {
      throw new BadRequestException(
        `Job category is not active: ${jobCategory.name}`,
      );
    }
  }

  async checkExistingBlog(dto: BlogFindOne, ignoreId?: string) {
    const existingBlog = await this.blogRepository.findOne(dto, ignoreId);

    if (existingBlog !== null) {
      throw new ConflictException('Blog with same slug already exists');
    }
  }
}
