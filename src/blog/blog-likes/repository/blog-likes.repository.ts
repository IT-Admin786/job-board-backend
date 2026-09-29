import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BlogLikeEntity } from '@/blog/blog-likes/entity';
import { BlogLikeKey } from '@/blog/blog-likes/types';

@Injectable()
export class BlogLikeRepository {
  constructor(
    @InjectRepository(BlogLikeEntity, 'postgres')
    private readonly repository: Repository<BlogLikeEntity>,
  ) {}

  async exists(dto: BlogLikeKey) {
    return this.repository.existsBy({
      blogId: dto.blogId,
      userId: dto.userId,
    });
  }

  // insert (not save): save() would silently turn a duplicate like into a
  // no-op update, whereas insert lets the composite primary key reject it.
  async create(dto: BlogLikeKey) {
    await this.repository.insert(dto);
    return this.repository.create(dto);
  }

  // Likes are physically deleted — the table has no soft-delete column.
  async delete(dto: BlogLikeKey) {
    return this.repository.delete({
      blogId: dto.blogId,
      userId: dto.userId,
    });
  }
}
