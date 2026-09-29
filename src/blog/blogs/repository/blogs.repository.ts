import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import {
  BlogCreate,
  BlogFindOne,
  BlogUpdate,
  BlogWithCounts,
} from '@/blog/blogs/types';
import { BlogStatusEnum } from '@/blog/types';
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

    if (dto.status) {
      queryBuilder.andWhere('blog.status = :status', { status: dto.status });
    }

    queryBuilder.orderBy('blog.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findDetailById(
    blogId: string,
    status?: BlogStatusEnum,
  ): Promise<BlogWithCounts | null> {
    const queryBuilder = this.createDetailQueryBuilder().where(
      'blog.blogId = :blogId',
      { blogId },
    );

    if (status) {
      queryBuilder.andWhere('blog.status = :status', { status });
    }

    return queryBuilder.getOne();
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

  async delete(blogId: string) {
    return this.repository.softDelete({ blogId });
  }

  async restore(blogId: string) {
    return this.repository.restore({ blogId });
  }

  // ====== Helper functions ======

  // Blog + the author's public fields + like/comment counts. Only
  // non-sensitive author columns are selected (never email/password hash).
  private createDetailQueryBuilder(): SelectQueryBuilder<BlogEntity> {
    return this.repository
      .createQueryBuilder('blog')
      .leftJoin('blog.author', 'author')
      .addSelect([
        'blog.createdAt',
        'blog.updatedAt',
        'author.staffId',
        'author.firstName',
        'author.lastName',
        'author.profileUrl',
        'blog.likeCount',
        'blog.commentCount',
      ]);
  }
}
