import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  EntityManager,
  MoreThan,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import {
  BlogCreate,
  BlogFindOne,
  BlogUpdate,
  FindAllBlogsOptions,
  JobCategoryCount,
  SaveBlogMediaCallback,
} from '@/blog/blogs/types';
import {
  BlogFilterStatusEnum,
  BlogSortByEnum,
  BlogStatusEnum,
} from '@/blog/types';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { paginate } from '@/shared/utils';

@Injectable()
export class BlogRepository {
  constructor(
    @InjectRepository(BlogEntity, 'postgres')
    private readonly repository: Repository<BlogEntity>,
  ) {}

  // With withActiveCategories, each blog also comes with its active
  // categories (tags); it limits the attached tags, not the blogs returned.
  // With onlyWithJobCategory, blogs without a job category (or with a
  // soft-deleted one) are left out, before pagination and the total count.
  async findAll(
    dto: FindBlogDto,
    {
      withActiveCategories = false,
      onlyWithJobCategory = false,
    }: FindAllBlogsOptions = {},
  ) {
    const queryBuilder = this.createDetailQueryBuilder();

    if (onlyWithJobCategory) {
      queryBuilder.innerJoin('blog.jobCategory', 'jobCategory');
    } else {
      queryBuilder.leftJoin('blog.jobCategory', 'jobCategory');
    }

    queryBuilder.addSelect(['jobCategory.jobCategoryId', 'jobCategory.name']);

    if (withActiveCategories) {
      this.joinActiveCategories(queryBuilder);
    }

    if (dto.search) {
      queryBuilder.andWhere(this.searchCondition(), {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status && dto.status !== BlogFilterStatusEnum.ALL) {
      queryBuilder.andWhere('blog.status = :status', { status: dto.status });
    }

    if (dto.tagId) {
      queryBuilder.andWhere(
        'EXISTS (SELECT 1 FROM "blog"."blog_tags" bt WHERE bt.blog_id = blog.blog_id AND bt.tag_id = :tagId)',
        { tagId: dto.tagId },
      );
    }

    if (dto.jobCategoryId) {
      queryBuilder.andWhere('blog.jobCategoryId = :jobCategoryId', {
        jobCategoryId: dto.jobCategoryId,
      });
    }

    queryBuilder.addSelect('blog.createdAt');

    switch (dto.sortBy) {
      case BlogSortByEnum.OLDEST:
        queryBuilder.orderBy('blog.createdAt', 'ASC');
        break;
      case BlogSortByEnum.POPULAR:
        queryBuilder
          .orderBy('blog.likeCount', 'DESC')
          .addOrderBy('blog.createdAt', 'DESC');
        break;
      default:
        queryBuilder.orderBy('blog.createdAt', 'DESC');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Blog count per active job category, honouring the search and status
  // filters but not tagId, jobCategoryId or pagination, so every category
  // keeps its full count. The filters sit in the join condition, so job
  // categories without matching blogs still come back with a count of 0.
  async countByJobCategory(dto: FindBlogDto): Promise<JobCategoryCount[]> {
    const blogConditions = [
      'blog.jobCategoryId = jobCategory.jobCategoryId',
      'blog.deletedAt IS NULL',
    ];

    if (dto.search) {
      blogConditions.push(this.searchCondition());
    }

    if (dto.status && dto.status !== BlogFilterStatusEnum.ALL) {
      blogConditions.push('blog.status = :status');
    }

    return this.repository.manager
      .createQueryBuilder(JobCategoryEntity, 'jobCategory')
      .select('jobCategory.jobCategoryId', 'jobCategoryId')
      .addSelect('jobCategory.name', 'name')
      .addSelect('COUNT(DISTINCT blog.blogId)::int', 'blogCount')
      .leftJoin(BlogEntity, 'blog', blogConditions.join(' AND '), {
        search: `%${dto.search}%`,
        status: dto.status,
      })
      .where('jobCategory.deactivatedAt IS NULL')
      .groupBy('jobCategory.jobCategoryId')
      .orderBy('jobCategory.name', 'ASC')
      .getRawMany<JobCategoryCount>();
  }

  // Also loads every category (tag) assigned to the blog, deactivated ones
  // included, since the admin edit form shows what the blog currently has.
  // The job category is joined the same way as in findAll.
  async findDetailById(
    blogId: string,
    status?: BlogStatusEnum,
  ): Promise<BlogEntity | null> {
    const queryBuilder = this.createMediaDetailQueryBuilder()
      .leftJoin('blog.jobCategory', 'jobCategory')
      .addSelect(['jobCategory.jobCategoryId', 'jobCategory.name'])
      .leftJoinAndSelect('blog.blogTags', 'blogTag')
      .leftJoinAndSelect('blogTag.tag', 'tag')
      .where('blog.blogId = :blogId', { blogId });

    if (status) {
      queryBuilder.andWhere('blog.status = :status', { status });
    }

    const blog = await queryBuilder.getOne();

    return blog;
  }

  // With withActiveCategories, the blog also comes with its active
  // categories (tags), as in findAll. The job category is joined the same
  // way as in findAll.
  async findDetailBySlug(
    slug: string,
    status?: BlogStatusEnum,
    withActiveCategories = false,
  ): Promise<BlogEntity | null> {
    const queryBuilder = this.createMediaDetailQueryBuilder()
      .leftJoinAndSelect('blog.jobCategory', 'jobCategory')
      .where('blog.slug = :slug', { slug });

    if (withActiveCategories) {
      this.joinActiveCategories(queryBuilder);
    }

    if (status) {
      queryBuilder.andWhere('blog.status = :status', { status });
    }

    const blog = await queryBuilder.getOne();

    return blog;
  }

  async findOne(dto: BlogFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('blog');

    if (dto.slug) {
      queryBuilder.andWhere('blog.slug = :slug', { slug: dto.slug });
    }

    if (ignoreId) {
      queryBuilder.andWhere('blog.blogId <> :blogId', { blogId: ignoreId });
    }

    return queryBuilder.getOne();
  }

  async findById(blogId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        blogId,
      },
      withDeleted,
    });
  }

  // The blog and its media are saved in one transaction.
  async create(dto: BlogCreate, onSaveMedia: SaveBlogMediaCallback) {
    return this.repository.manager.transaction(async (manager) => {
      const newBlog = manager.create(BlogEntity, dto);
      const savedBlog = await manager.save(newBlog);

      await onSaveMedia(manager, savedBlog.blogId);

      return savedBlog;
    });
  }

  async update(
    blog: BlogEntity,
    dto: BlogUpdate,
    onSaveMedia: SaveBlogMediaCallback,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      manager.merge(BlogEntity, blog, dto);
      const savedBlog = await manager.save(blog);

      await onSaveMedia(manager, blog.blogId);

      return savedBlog;
    });
  }

  async findTagIds(blogId: string) {
    const blogTags = await this.repository.manager.find(BlogTagEntity, {
      select: { tagId: true },
      where: { blogId },
    });

    return blogTags.map((blogTag) => blogTag.tagId);
  }

  // Replaces the blog's categories with exactly tagIds, inside the caller's
  // transaction.
  async replaceTags(manager: EntityManager, blogId: string, tagIds: string[]) {
    await manager.delete(BlogTagEntity, { blogId });

    if (tagIds.length) {
      await manager.insert(
        BlogTagEntity,
        tagIds.map((tagId) => ({ blogId, tagId })),
      );
    }
  }

  async publish(blog: BlogEntity) {
    blog.status = BlogStatusEnum.PUBLISHED;
    blog.publishedAt = new Date();
    return this.repository.save(blog);
  }

  async archive(blog: BlogEntity) {
    blog.status = BlogStatusEnum.ARCHIVED;
    return this.repository.save(blog);
  }

  async unarchive(blog: BlogEntity) {
    blog.status = BlogStatusEnum.DRAFT;
    return this.repository.save(blog);
  }

  async delete(blogId: string) {
    return this.repository.softDelete({ blogId });
  }

  async restore(blogId: string) {
    return this.repository.restore({ blogId });
  }

  async incrementLikeCount(blogId: string) {
    return this.repository.increment({ blogId }, 'likeCount', 1);
  }

  // Individual likes aren't stored, so the counter is the only guard against
  // going negative.
  async decrementLikeCount(blogId: string) {
    return this.repository.decrement(
      { blogId, likeCount: MoreThan(0) },
      'likeCount',
      1,
    );
  }

  // ====== Helper functions ======

  // Parenthesised, since a plain string condition isn't wrapped by TypeORM
  // and the OR would otherwise escape the other filters.
  private searchCondition() {
    return '(blog.title ILIKE :search OR blog.excerpt ILIKE :search)';
  }

  // Deactivated tags are left off the join, so they come back as null.
  private joinActiveCategories(queryBuilder: SelectQueryBuilder<BlogEntity>) {
    queryBuilder
      .leftJoinAndSelect('blog.blogTags', 'blogTag')
      .leftJoinAndSelect('blogTag.tag', 'tag', 'tag.deactivatedAt IS NULL');
  }

  // Blog + author. likeCount is a column on the blog itself and commentCount
  // is a virtual column on the entity.
  private createDetailQueryBuilder(): SelectQueryBuilder<BlogEntity> {
    return this.repository
      .createQueryBuilder('blog')
      .leftJoinAndSelect('blog.author', 'author');
  }

  // Single-blog detail also loads the blog's content media. Listings skip
  // this join.
  private createMediaDetailQueryBuilder(): SelectQueryBuilder<BlogEntity> {
    return this.createDetailQueryBuilder()
      .leftJoinAndSelect('blog.blogMedia', 'blogMedia')
      .leftJoinAndSelect('blogMedia.media', 'media');
  }
}
