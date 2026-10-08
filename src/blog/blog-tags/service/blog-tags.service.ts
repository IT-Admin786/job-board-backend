import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AssignBlogTagsDto } from '@/blog/blog-tags/dto';
import { BlogTagRepository } from '@/blog/blog-tags/repository';
import { BlogsService } from '@/blog/blogs/service';
import { TagsService } from '@/blog/tags/service';
import { ActiveStatusEnum } from '@/shared/types';

@Injectable()
export class BlogTagsService {
  constructor(
    private readonly blogTagRepository: BlogTagRepository,
    private readonly blogsService: BlogsService,
    private readonly tagsService: TagsService,
  ) {}

  // Admins see every assigned tag, including ones deactivated after they
  // were assigned.
  async findAll(blogId: string) {
    await this.blogsService.findById(blogId);

    return this.tagsService.findAllForBlog(blogId);
  }

  // Only active tags of a published blog are ever shown publicly.
  async findAllPublic(blogId: string) {
    await this.blogsService.findPublishedById(blogId);

    return this.tagsService.findAllForBlog(blogId, ActiveStatusEnum.ACTIVE);
  }

  async assign(blogId: string, dto: AssignBlogTagsDto) {
    await this.blogsService.findById(blogId);
    await this.tagsService.findActiveByIds(dto.tagIds);

    const alreadyAssigned = await this.blogTagRepository.findAllForBlogByTagIds(
      blogId,
      dto.tagIds,
    );

    if (alreadyAssigned.length) {
      throw new ConflictException(
        `Tags already assigned to this blog: ${alreadyAssigned
          .map((blogTag) => blogTag.tag.name)
          .join(', ')}`,
      );
    }

    await this.blogTagRepository.createMany(
      dto.tagIds.map((tagId) => ({ blogId, tagId })),
    );

    return this.findAll(blogId);
  }

  async remove(blogId: string, tagId: string) {
    await this.blogsService.findById(blogId);

    const blogTag = await this.blogTagRepository.findOne(blogId, tagId);

    if (!blogTag) {
      throw new NotFoundException('Tag is not assigned to this blog');
    }

    return this.blogTagRepository.delete(blogTag.blogTagId);
  }
}
