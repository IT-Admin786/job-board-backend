import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindBlogCommentDto } from '@/blog/blog-comments/dto';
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

  // Paginates active top-level comments, each with its active replies.
  // Only public contact fields are selected for the commenter.
  async findAllForBlog(blogId: string, dto: FindBlogCommentDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('comment')
      .leftJoin('comment.user', 'user')
      .leftJoinAndSelect(
        'comment.replies',
        'reply',
        'reply.status = :activeStatus',
      )
      .leftJoin('reply.user', 'replyUser')
      .addSelect([
        'comment.createdAt',
        'comment.updatedAt',
        'user.contactId',
        'user.firstName',
        'user.lastName',
        'user.profileUrl',
        'reply.createdAt',
        'reply.updatedAt',
        'replyUser.contactId',
        'replyUser.firstName',
        'replyUser.lastName',
        'replyUser.profileUrl',
      ])
      .where('comment.blogId = :blogId', { blogId })
      .andWhere('comment.parentCommentId IS NULL')
      .andWhere('comment.status = :activeStatus')
      .setParameter('activeStatus', BlogCommentStatusEnum.ACTIVE);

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

  // Soft delete per the blog comment rules: mark the status as deleted and
  // stamp deleted_at together. Replies go with their parent — they'd no
  // longer be reachable from the comment listing, but would still be
  // counted in the blog's commentCount.
  async delete(blogCommentId: string) {
    return this.repository.update(
      [{ blogCommentId }, { parentCommentId: blogCommentId }],
      { status: BlogCommentStatusEnum.DELETED, deletedAt: new Date() },
    );
  }
}
