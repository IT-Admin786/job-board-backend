import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository, SelectQueryBuilder } from 'typeorm';

import {
  FindBlogCommentAdminDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentCreate } from '@/blog/blog-comments/types';
import { BlogCommentStatusEnum } from '@/blog/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class BlogCommentRepository {
  constructor(
    @InjectRepository(BlogCommentEntity, 'postgres')
    private readonly repository: Repository<BlogCommentEntity>,
  ) {}

  // Paginates approved top-level comments, each with its approved replies.
  async findAllPublicForBlog(blogId: string, dto: FindBlogCommentDto) {
    return this.findAllForBlog(
      blogId,
      { ...dto, status: BlogCommentStatusEnum.APPROVED },
      false,
    );
  }

  // Paginates top-level comments of any status, each with its replies, and
  // includes the commenter's email and phone. With a status filter, replies
  // are limited to that status and a top-level comment is kept when either
  // it or one of its replies matches, so pending replies under an approved
  // comment still surface for moderation.
  async findAllAdminForBlog(blogId: string, dto: FindBlogCommentAdminDto) {
    return this.findAllForBlog(blogId, dto, true);
  }

  async findDetailById(blogCommentId: string) {
    return this.createDetailQueryBuilder()
      .leftJoinAndSelect('comment.replies', 'reply')
      .addSelect(['reply.createdAt', 'reply.updatedAt'])
      .addSelect(['reply.email', 'reply.phone'])
      .where('comment.blogCommentId = :blogCommentId', { blogCommentId })
      .orderBy('reply.createdAt', 'ASC')
      .getOne();
  }

  async findById(blogCommentId: string) {
    return this.repository.findOne({
      where: {
        blogCommentId,
      },
    });
  }

  async create(dto: BlogCommentCreate) {
    const newComment = this.repository.create(dto);
    return this.repository.save(newComment);
  }

  async updateStatus(blogCommentId: string, status: BlogCommentStatusEnum) {
    return this.repository.update({ blogCommentId }, { status });
  }

  async incrementLikeCount(blogCommentId: string) {
    return this.repository.increment({ blogCommentId }, 'likeCount', 1);
  }

  // Individual likes aren't stored, so the counter is the only guard against
  // going negative.
  async decrementLikeCount(blogCommentId: string) {
    return this.repository.decrement(
      { blogCommentId, likeCount: MoreThan(0) },
      'likeCount',
      1,
    );
  }

  // Soft delete. Replies go with their parent — they'd no longer be
  // reachable from the comment listing, but would still be counted in the
  // blog's commentCount.
  async delete(blogCommentId: string) {
    return this.repository
      .createQueryBuilder()
      .softDelete()
      .where('blog_comment_id = :blogCommentId', { blogCommentId })
      .orWhere('parent_comment_id = :blogCommentId', { blogCommentId })
      .execute();
  }

  // ====== Helper functions ======

  // Comment with its timestamps and the commenter's contact details.
  private createDetailQueryBuilder(): SelectQueryBuilder<BlogCommentEntity> {
    return this.repository
      .createQueryBuilder('comment')
      .addSelect([
        'comment.createdAt',
        'comment.updatedAt',
        'comment.email',
        'comment.phone',
      ]);
  }

  private async findAllForBlog(
    blogId: string,
    dto: FindBlogCommentAdminDto,
    forAdmin: boolean,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('comment')
      .leftJoinAndSelect(
        'comment.replies',
        'reply',
        dto.status ? 'reply.status = :status' : undefined,
      )
      .addSelect([
        'comment.createdAt',
        'comment.updatedAt',
        'reply.createdAt',
        'reply.updatedAt',
      ])
      .where('comment.blogId = :blogId', { blogId })
      .andWhere('comment.parentCommentId IS NULL');

    if (forAdmin) {
      queryBuilder.addSelect([
        'comment.email',
        'comment.phone',
        'reply.email',
        'reply.phone',
      ]);
    }

    if (dto.status) {
      queryBuilder.setParameter('status', dto.status);

      if (forAdmin) {
        queryBuilder.andWhere(
          `(comment.status = :status OR EXISTS (${this.repository
            .createQueryBuilder('matchingReply')
            .select('1')
            .where('matchingReply.parentCommentId = comment.blogCommentId')
            .andWhere('matchingReply.status = :status')
            .getQuery()}))`,
        );
      } else {
        queryBuilder.andWhere('comment.status = :status');
      }
    }

    if (dto.search) {
      queryBuilder.andWhere('comment.comment ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .orderBy('comment.createdAt', 'DESC')
      .addOrderBy('reply.createdAt', 'ASC')
      .getManyAndCount();
  }
}
