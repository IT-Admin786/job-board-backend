import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateBlogCommentDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentRepository } from '@/blog/blog-comments/repository';
import { BlogsService } from '@/blog/blogs/service';
import { BlogCommentStatusEnum } from '@/blog/types';

// contactId must always be the authenticated contact's id, never a value
// taken from the request. create/deleteOwn have no controller yet: the
// codebase has no contact authentication to protect them with.
@Injectable()
export class BlogCommentsService {
  constructor(
    private readonly blogCommentRepository: BlogCommentRepository,
    private readonly blogsService: BlogsService,
  ) {}

  async findAllPublic(blogId: string, dto: FindBlogCommentDto) {
    await this.blogsService.findPublishedById(blogId);

    const [comments, total] = await this.blogCommentRepository.findAllForBlog(
      blogId,
      dto,
    );

    return { data: comments, total };
  }

  async findAll(blogId: string, dto: FindBlogCommentDto) {
    await this.blogsService.findById(blogId);

    const [comments, total] = await this.blogCommentRepository.findAllForBlog(
      blogId,
      dto,
    );

    return { data: comments, total };
  }

  async create(blogId: string, contactId: string, dto: CreateBlogCommentDto) {
    await this.blogsService.findPublishedById(blogId);

    if (dto.parentCommentId) {
      await this.checkParentComment(blogId, dto.parentCommentId);
    }

    return this.blogCommentRepository.create({
      blogId,
      userId: contactId,
      comment: dto.comment,
      parentCommentId: dto.parentCommentId ?? null,
    });
  }

  // A contact may only delete their own comment.
  async deleteOwn(blogId: string, blogCommentId: string, contactId: string) {
    const comment = await this.findByIdForBlog(blogId, blogCommentId);

    if (comment.userId !== contactId) {
      throw new ForbiddenException('You can only delete your own comment');
    }

    return this.blogCommentRepository.delete(blogCommentId);
  }

  // Admins may delete any comment.
  async delete(blogId: string, blogCommentId: string) {
    await this.findByIdForBlog(blogId, blogCommentId);

    return this.blogCommentRepository.delete(blogCommentId);
  }

  // ====== Helper functions ======

  async findByIdForBlog(blogId: string, blogCommentId: string) {
    const comment = await this.blogCommentRepository.findById(blogCommentId);

    if (!comment || comment.blogId !== blogId) {
      throw new NotFoundException('Blog comment not found');
    }

    return comment;
  }

  // Replies are one level deep: the parent must be an active, top-level
  // comment on the same blog. This keeps GET /comments (top-level comments
  // with their replies) a complete view of the thread.
  async checkParentComment(blogId: string, parentCommentId: string) {
    const parent = await this.blogCommentRepository.findById(parentCommentId);

    if (!parent || parent.status !== BlogCommentStatusEnum.ACTIVE) {
      throw new BadRequestException('Parent comment not found');
    }

    if (parent.blogId !== blogId) {
      throw new BadRequestException(
        'Parent comment does not belong to this blog',
      );
    }

    if (parent.parentCommentId !== null) {
      throw new BadRequestException('Cannot reply to a reply');
    }
  }
}
