import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateTagDto,
  FindTagDto,
  FindTagPublicDto,
  UpdateTagDto,
} from '@/blog/tags/dto';
import { TagRepository } from '@/blog/tags/repository';
import { TagFindOne } from '@/blog/tags/types';
import { ActiveStatusEnum } from '@/shared/types';

@Injectable()
export class TagsService {
  constructor(private readonly tagRepository: TagRepository) {}

  async findAll(dto: FindTagDto) {
    const [tags, total] = await this.tagRepository.findAll(dto);

    return { data: tags, total };
  }

  // Public listings only ever show active tags.
  async findAllPublic(dto: FindTagPublicDto) {
    const [tags, total] = await this.tagRepository.findAll({
      ...dto,
      status: ActiveStatusEnum.ACTIVE,
    });

    return { data: tags, total };
  }

  async findAllForBlog(blogId: string, status?: ActiveStatusEnum) {
    return this.tagRepository.findAllForBlog(blogId, status);
  }

  async findDetailById(tagId: string) {
    const tag = await this.tagRepository.findDetailById(tagId);

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
  }

  async findById(tagId: string) {
    const tag = await this.tagRepository.findById(tagId);

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
  }

  // The tags must all exist and be active to be newly assigned to a blog.
  async findActiveByIds(tagIds: string[]) {
    const tags = await this.tagRepository.findByIds(tagIds);
    const foundIds = new Set<string>();
    const inactiveNames: string[] = [];

    for (const tag of tags) {
      foundIds.add(tag.tagId);

      if (tag.status !== ActiveStatusEnum.ACTIVE) {
        inactiveNames.push(tag.name);
      }
    }

    const missingIds = tagIds.filter((tagId) => !foundIds.has(tagId));

    if (missingIds.length) {
      throw new BadRequestException(`Tags not found: ${missingIds.join(', ')}`);
    }

    if (inactiveNames.length) {
      throw new BadRequestException(
        `Inactive tags cannot be assigned: ${inactiveNames.join(', ')}`,
      );
    }

    return tags;
  }

  async create(dto: CreateTagDto) {
    await this.checkExistingTag({ name: dto.name });

    const tag = await this.tagRepository.create({
      ...dto,
      status: ActiveStatusEnum.ACTIVE,
    });

    return this.findDetailById(tag.tagId);
  }

  async update(tagId: string, dto: UpdateTagDto) {
    const tag = await this.findById(tagId);

    if (dto.name) {
      await this.checkExistingTag({ name: dto.name }, tagId);
    }

    await this.tagRepository.update(tag, dto);

    return this.findDetailById(tagId);
  }

  async activate(tagId: string) {
    return this.updateStatus(tagId, ActiveStatusEnum.ACTIVE);
  }

  async deactivate(tagId: string) {
    return this.updateStatus(tagId, ActiveStatusEnum.INACTIVE);
  }

  // Deactivating keeps the tag on the blogs it is already assigned to; it
  // just can't be assigned to more.
  async updateStatus(tagId: string, status: ActiveStatusEnum) {
    const tag = await this.findById(tagId);

    if (tag.status === status) {
      throw new ConflictException(`Tag is already ${status}`);
    }

    await this.tagRepository.updateStatus(tag, status);

    return this.findDetailById(tagId);
  }

  async restore(tagId: string) {
    const tag = await this.tagRepository.findById(tagId, true);

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return this.tagRepository.restore(tagId);
  }

  // Soft delete, and only for tags no blog uses — deleting must never
  // change a blog's tags behind its back.
  async delete(tagId: string) {
    await this.findById(tagId);

    if (await this.tagRepository.isAssignedToAnyBlog(tagId)) {
      throw new ConflictException(
        'Tag is assigned to one or more blogs, deactivate it instead',
      );
    }

    return this.tagRepository.delete(tagId);
  }

  // ====== Helper functions ======

  async checkExistingTag(dto: TagFindOne, ignoreId?: string) {
    const existingTag = await this.tagRepository.findOne(dto, ignoreId);

    if (existingTag !== null) {
      throw new ConflictException('Tag with same name already exists');
    }
  }
}
