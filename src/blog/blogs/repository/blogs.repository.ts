import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, MoreThan, Repository, SelectQueryBuilder } from 'typeorm';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogCreate, BlogFindOne, BlogUpdate } from '@/blog/blogs/types';
import { BlogFilterStatusEnum, BlogStatusEnum } from '@/blog/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class BlogRepository {
  constructor(
    @InjectRepository(BlogEntity, 'postgres')
    private readonly repository: Repository<BlogEntity>,
  ) {}

  async findAll(dto: FindBlogDto) {
    const queryBuilder = this.createDetailQueryBuilder();

    if (dto.search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere('blog.title ILIKE :search', {
            search: `%${dto.search}%`,
          });
          qb.orWhere('blog.excerpt ILIKE :search', {
            search: `%${dto.search}%`,
          });
        }),
      );
    }

    // Archived blogs are only listed through the archived filter, which
    // replaces the status filter.
    if (dto.archived) {
      queryBuilder.andWhere('blog.status = :status', {
        status: BlogStatusEnum.ARCHIVED,
      });
    } else {
      queryBuilder.andWhere('blog.status <> :archivedStatus', {
        archivedStatus: BlogStatusEnum.ARCHIVED,
      });

      if (dto.status && dto.status !== BlogFilterStatusEnum.ALL) {
        queryBuilder.andWhere('blog.status = :status', { status: dto.status });
      }
    }

    queryBuilder.addSelect('blog.createdAt').orderBy('blog.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findDetailById(
    blogId: string,
    status?: BlogStatusEnum,
  ): Promise<BlogEntity | null> {
    const queryBuilder = this.createDetailQueryBuilder().where(
      'blog.blogId = :blogId',
      { blogId },
    );

    if (status) {
      queryBuilder.andWhere('blog.status = :status', { status });
    }

    const blog = await queryBuilder.getOne();

    return blog;
  }

  async findDetailBySlug(
    slug: string,
    status?: BlogStatusEnum,
  ): Promise<BlogEntity | null> {
    const queryBuilder = this.createDetailQueryBuilder().where(
      'blog.slug = :slug',
      { slug },
    );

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

  async create(dto: BlogCreate) {
    const newBlog = this.repository.create(dto);
    return this.repository.save(newBlog);
  }

  async update(blog: BlogEntity, dto: BlogUpdate) {
    this.repository.merge(blog, dto);
    return this.repository.save(blog);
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

  // Blog + author. likeCount is a column on the blog itself and commentCount
  // is a virtual column on the entity.
  private createDetailQueryBuilder(): SelectQueryBuilder<BlogEntity> {
    return this.repository
      .createQueryBuilder('blog')
      .leftJoinAndSelect('blog.author', 'author');
  }
}
