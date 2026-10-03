import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateBlogCommentDto,
  FindBlogCommentAdminDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentRepository } from '@/blog/blog-comments/repository';
import { BlogsService } from '@/blog/blogs/service';
import { BlogCommentStatusEnum } from '@/blog/types';

// likeComment/unlikeComment have no controller yet.
@Injectable()
export class BlogCommentsService {
  constructor(
    private readonly blogCommentRepository: BlogCommentRepository,
    private readonly blogsService: BlogsService,
  ) {}

  // Only approved comments are ever shown publicly.
  async findAllPublic(blogId: string, dto: FindBlogCommentDto) {
    await this.blogsService.findPublishedById(blogId);

    const [comments, total] =
      await this.blogCommentRepository.findAllPublicForBlog(blogId, dto);

    return { data: comments, total };
  }

  async findAll(blogId: string, dto: FindBlogCommentAdminDto) {
    await this.blogsService.findById(blogId);

    const [comments, total] =
      await this.blogCommentRepository.findAllAdminForBlog(blogId, dto);

    return { data: comments, total };
  }

  async findDetailById(blogId: string, blogCommentId: string) {
    await this.findByIdForBlog(blogId, blogCommentId);

    const comment =
      await this.blogCommentRepository.findDetailById(blogCommentId);

    if (!comment) {
      throw new NotFoundException('Blog comment not found');
    }

    return comment;
  }

  // New comments always start pending moderation with no likes — neither
  // is taken from the request.
  async create(blogId: string, dto: CreateBlogCommentDto) {
    await this.blogsService.findPublishedById(blogId);

    if (dto.parentCommentId) {
      await this.checkParentComment(blogId, dto.parentCommentId);
    }

    const comment = await this.blogCommentRepository.create({
      blogId,
      email: dto.email,
      phone: dto.phone,
      comment: dto.comment,
      parentCommentId: dto.parentCommentId ?? null,
      status: BlogCommentStatusEnum.PENDING,
      likeCount: 0,
    });

    return this.findDetailById(blogId, comment.blogCommentId);
  }

  async approve(blogId: string, blogCommentId: string) {
    return this.moderate(blogId, blogCommentId, BlogCommentStatusEnum.APPROVED);
  }

  async reject(blogId: string, blogCommentId: string) {
    return this.moderate(blogId, blogCommentId, BlogCommentStatusEnum.REJECTED);
  }

  // Admins may delete any comment.
  async delete(blogId: string, blogCommentId: string) {
    await this.findByIdForBlog(blogId, blogCommentId);

    return this.blogCommentRepository.delete(blogCommentId);
  }

  // Likes are a plain counter: individual likes aren't stored, so there is
  // no per-user "already liked" check.
  async likeComment(blogId: string, blogCommentId: string) {
    await this.blogsService.findPublishedById(blogId);
    await this.findApprovedByIdForBlog(blogId, blogCommentId);

    await this.blogCommentRepository.incrementLikeCount(blogCommentId);
  }

  async unlikeComment(blogId: string, blogCommentId: string) {
    await this.findByIdForBlog(blogId, blogCommentId);

    await this.blogCommentRepository.decrementLikeCount(blogCommentId);
  }

  // ====== Helper functions ======

  async findByIdForBlog(blogId: string, blogCommentId: string) {
    const comment = await this.blogCommentRepository.findById(blogCommentId);

    if (!comment || comment.blogId !== blogId) {
      throw new NotFoundException('Blog comment not found');
    }

    return comment;
  }

  async findApprovedByIdForBlog(blogId: string, blogCommentId: string) {
    const comment = await this.findByIdForBlog(blogId, blogCommentId);

    if (comment.status !== BlogCommentStatusEnum.APPROVED) {
      throw new NotFoundException('Blog comment not found');
    }

    return comment;
  }

  // Only pending comments can be moderated: pending → approved / rejected.
  async moderate(
    blogId: string,
    blogCommentId: string,
    status: BlogCommentStatusEnum,
  ) {
    const comment = await this.findByIdForBlog(blogId, blogCommentId);

    if (comment.status !== BlogCommentStatusEnum.PENDING) {
      throw new ConflictException(`Blog comment is already ${comment.status}`);
    }

    await this.blogCommentRepository.updateStatus(blogCommentId, status);

    return this.findDetailById(blogId, blogCommentId);
  }

  // Replies are one level deep: the parent must be an approved, top-level
  // comment on the same blog. This keeps GET /comments (top-level comments
  // with their replies) a complete view of the thread.
  async checkParentComment(blogId: string, parentCommentId: string) {
    const parent = await this.blogCommentRepository.findById(parentCommentId);

    if (!parent || parent.status !== BlogCommentStatusEnum.APPROVED) {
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
