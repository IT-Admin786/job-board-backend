import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { BlogTagCreate } from '@/blog/blog-tags/types';

@Injectable()
export class BlogTagRepository {
  constructor(
    @InjectRepository(BlogTagEntity, 'postgres')
    private readonly repository: Repository<BlogTagEntity>,
  ) {}

  async findOne(blogId: string, tagId: string) {
    return this.repository.findOne({
      where: {
        blogId,
        tagId,
      },
    });
  }

  async findAllForBlogByTagIds(blogId: string, tagIds: string[]) {
    return this.repository.find({
      where: {
        blogId,
        tagId: In(tagIds),
      },
      relations: { tag: true },
    });
  }

  // A single multi-row insert, so either every tag is assigned or none is.
  async createMany(dtos: BlogTagCreate[]) {
    return this.repository.insert(dtos);
  }

  // Hard delete — only the assignment goes, never the tag itself.
  async delete(blogTagId: string) {
    return this.repository.delete({ blogTagId });
  }
}
