import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';

import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogLikeEntity } from '@/blog/blog-likes/entity';
import { BlogEntity } from '@/blog/blogs/entity';
import {
  BlogCreate,
  BlogFindAllOptions,
  BlogFindOne,
  BlogUpdate,
  BlogWithCounts,
} from '@/blog/blogs/types';
import { BlogCommentStatusEnum, BlogStatusEnum } from '@/blog/types';
import { paginate } from '@/shared/utils';

// Raw row shape of createDetailQueryBuilder: the blog's id column plus the
// two count subqueries (Postgres returns COUNT(*) as a string).
type BlogCountsRaw = {
  blog_blog_id: string;
  likeCount: string;
  commentCount: string;
};

@Injectable()
export class BlogRepository {
  constructor(
    @InjectRepository(BlogEntity, 'postgres')
    private readonly repository: Repository<BlogEntity>,
  ) {}

  async findAll(dto: BlogFindAllOptions): Promise<[BlogWithCounts[], number]> {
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

    if (dto.status === BlogStatusEnum.PUBLISHED) {
      queryBuilder.orderBy('blog.publishedAt', 'DESC');
    } else {
      queryBuilder.orderBy('blog.createdAt', 'DESC');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    const [{ entities, raw }, total] = await Promise.all([
      queryBuilder.getRawAndEntities(),
      queryBuilder.getCount(),
    ]);

    return [this.mapCounts(entities, raw as BlogCountsRaw[]), total];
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

    const { entities, raw } = await queryBuilder.getRawAndEntities();

    return this.mapCounts(entities, raw as BlogCountsRaw[])[0] ?? null;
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
      ])
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(*)', 'count')
          .from(BlogLikeEntity, 'blogLike')
          .where('blogLike.blogId = blog.blogId');
      }, 'likeCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(*)', 'count')
          .from(BlogCommentEntity, 'blogComment')
          .where('blogComment.blogId = blog.blogId')
          .andWhere('blogComment.status = :activeCommentStatus', {
            activeCommentStatus: BlogCommentStatusEnum.ACTIVE,
          })
          .andWhere('blogComment.deletedAt IS NULL');
      }, 'commentCount');
  }

  // Raw rows are matched to entities by id rather than by position, since
  // the author join may change how TypeORM orders/deduplicates raw rows.
  private mapCounts(
    entities: BlogEntity[],
    raw: BlogCountsRaw[],
  ): BlogWithCounts[] {
    const countsByBlogId = new Map(raw.map((row) => [row.blog_blog_id, row]));

    return entities.map((blog) => {
      const counts = countsByBlogId.get(blog.blogId);

      return Object.assign(blog, {
        likeCount: Number(counts?.likeCount ?? 0),
        commentCount: Number(counts?.commentCount ?? 0),
      });
    });
  }
}
