import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import { BlogLikeRepository } from '@/blog/blog-likes/repository';
import { BlogsService } from '@/blog/blogs/service';

const UNIQUE_VIOLATION = '23505';

// contactId must always be the authenticated contact's id, never a value
// taken from the request. These methods have no controller yet: the
// codebase has no contact authentication to protect like/unlike endpoints
// with.
@Injectable()
export class BlogLikesService {
  constructor(
    private readonly blogLikeRepository: BlogLikeRepository,
    private readonly blogsService: BlogsService,
  ) {}

  async like(blogId: string, contactId: string) {
    await this.blogsService.findPublishedById(blogId);

    const key = { blogId, userId: contactId };

    if (await this.blogLikeRepository.exists(key)) {
      throw new ConflictException('Blog is already liked');
    }

    try {
      return await this.blogLikeRepository.create(key);
    } catch (error) {
      // Two concurrent likes can both pass the exists() check above — the
      // composite primary key is what actually rejects the second one.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ) {
        throw new ConflictException('Blog is already liked');
      }
      throw error;
    }
  }

  async unlike(blogId: string, contactId: string) {
    await this.blogsService.findById(blogId);

    const result = await this.blogLikeRepository.delete({
      blogId,
      userId: contactId,
    });

    if (!result.affected) {
      throw new NotFoundException('Blog like not found');
    }
  }

  async isLiked(blogId: string, contactId: string) {
    return this.blogLikeRepository.exists({ blogId, userId: contactId });
  }
}
