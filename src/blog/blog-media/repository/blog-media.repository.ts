import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { BlogMediaEntity } from '@/blog/blog-media/entity';
import { BlogMediaCreate } from '@/blog/blog-media/types';
import { BlogMediaRoleEnum } from '@/blog/types';

@Injectable()
export class BlogMediaRepository {
  constructor(
    @InjectRepository(BlogMediaEntity, 'postgres')
    private readonly repository: Repository<BlogMediaEntity>,
  ) {}

  async findAllForBlog(blogId: string) {
    return this.repository.find({
      where: {
        blogId,
      },
    });
  }

  // Hard delete of the blog's media with this role, except keepMediaIds —
  // only the assignment goes, never the media itself.
  async deleteForBlog(
    blogId: string,
    mediaRole: BlogMediaRoleEnum,
    keepMediaIds: string[] = [],
    manager?: EntityManager,
  ) {
    const repository = this.getRepository(manager);

    return repository.delete({
      blogId,
      mediaRole,
      ...(keepMediaIds.length && { mediaId: Not(In(keepMediaIds)) }),
    });
  }

  // A single multi-row upsert, so media already assigned to the blog just
  // get their new role/order.
  async upsertMany(dtos: BlogMediaCreate[], manager?: EntityManager) {
    const repository = this.getRepository(manager);

    return repository.upsert(dtos, {
      conflictPaths: ['blogId', 'mediaId'],
    });
  }

  // ====== Helper functions ======

  private getRepository(manager?: EntityManager) {
    return manager ? manager.getRepository(BlogMediaEntity) : this.repository;
  }
}
