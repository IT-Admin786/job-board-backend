import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import { FindTagDto } from '@/blog/tags/dto';
import { TagEntity } from '@/blog/tags/entity';
import {
  TagCreate,
  TagFindOne,
  TagSortByEnum,
  TagUpdate,
} from '@/blog/tags/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class TagRepository {
  constructor(
    @InjectRepository(TagEntity, 'postgres')
    private readonly repository: Repository<TagEntity>,
  ) {}

  async findAll(dto: FindTagDto) {
    const queryBuilder = this.createDetailQueryBuilder();

    if (dto.search) {
      queryBuilder.andWhere('tag.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.ACTIVE) {
      queryBuilder.andWhere('tag.deactivatedAt IS NULL');
    } else if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('tag.deactivatedAt IS NOT NULL');
    }

    switch (dto.sortBy) {
      case TagSortByEnum.OLDEST:
        queryBuilder.orderBy('tag.createdAt', 'ASC');
        break;
      case TagSortByEnum.NAME_ASC:
        queryBuilder.orderBy('tag.name', 'ASC');
        break;
      case TagSortByEnum.NAME_DESC:
        queryBuilder.orderBy('tag.name', 'DESC');
        break;
      default:
        queryBuilder.orderBy('tag.createdAt', 'DESC');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Tags assigned to the blog, optionally limited to one status.
  async findAllForBlog(blogId: string, status?: ActiveStatusEnum) {
    const queryBuilder = this.createDetailQueryBuilder().innerJoin(
      'tag.blogTags',
      'blogTag',
      'blogTag.blogId = :blogId',
      { blogId },
    );

    if (status === ActiveStatusEnum.ACTIVE) {
      queryBuilder.andWhere('tag.deactivatedAt IS NULL');
    } else if (status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('tag.deactivatedAt IS NOT NULL');
    }

    return queryBuilder.orderBy('tag.name', 'ASC').getMany();
  }

  async findDetailById(tagId: string) {
    return this.createDetailQueryBuilder()
      .where('tag.tagId = :tagId', { tagId })
      .getOne();
  }

  // Names are compared case-insensitively, so "AI" and "ai" can't coexist.
  async findOne(dto: TagFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('tag');

    if (dto.name) {
      queryBuilder.andWhere('LOWER(tag.name) = LOWER(:name)', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere('tag.tagId <> :tagId', { tagId: ignoreId });
    }

    return queryBuilder.getOne();
  }

  async findById(tagId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        tagId,
      },
      withDeleted,
    });
  }

  async findByIds(tagIds: string[]) {
    return this.repository
      .createQueryBuilder('tag')
      .where('tag.tagId IN (:...tagIds)', { tagIds })
      .distinct(true)
      .getMany();
  }

  async isAssignedToAnyBlog(tagId: string) {
    return this.repository
      .createQueryBuilder('tag')
      .innerJoin('tag.blogTags', 'blogTag')
      .where('tag.tagId = :tagId', { tagId })
      .getExists();
  }

  async create(dto: TagCreate) {
    const newTag = this.repository.create(dto);
    return this.repository.save(newTag);
  }

  async update(tag: TagEntity, dto: TagUpdate) {
    this.repository.merge(tag, dto);
    return this.repository.save(tag);
  }

  async deactivate(tag: TagEntity) {
    tag.deactivatedAt = new Date();
    return this.repository.save(tag);
  }

  async activate(tag: TagEntity) {
    tag.deactivatedAt = null;
    return this.repository.save(tag);
  }

  async delete(tagId: string) {
    return this.repository.softDelete({ tagId });
  }

  async restore(tagId: string) {
    return this.repository.restore({ tagId });
  }

  // ====== Helper functions ======

  private createDetailQueryBuilder(): SelectQueryBuilder<TagEntity> {
    return this.repository
      .createQueryBuilder('tag')
      .addSelect(['tag.createdAt', 'tag.updatedAt']);
  }
}
