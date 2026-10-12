import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';

import { FindMediaDto } from '@/blog/media/dto';
import { MediaEntity } from '@/blog/media/entity';
import { MediaCreate, MediaUpdate } from '@/blog/media/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class MediaRepository {
  constructor(
    @InjectRepository(MediaEntity, 'postgres')
    private readonly repository: Repository<MediaEntity>,
  ) {}

  async findAll(dto: FindMediaDto) {
    const queryBuilder = this.createDetailQueryBuilder();

    if (dto.search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere('media.fileName ILIKE :search', {
            search: `%${dto.search}%`,
          });
          qb.orWhere('media.altText ILIKE :search', {
            search: `%${dto.search}%`,
          });
        }),
      );
    }

    if (dto.mediaType) {
      queryBuilder.andWhere('media.mediaType = :mediaType', {
        mediaType: dto.mediaType,
      });
    }

    queryBuilder.orderBy('media.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findDetailById(mediaId: string) {
    return this.createDetailQueryBuilder()
      .where('media.mediaId = :mediaId', { mediaId })
      .getOne();
  }

  async findById(mediaId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        mediaId,
      },
      withDeleted,
    });
  }

  async findByIds(mediaIds: string[]) {
    return this.repository
      .createQueryBuilder('media')
      .where('media.mediaId IN (:...mediaIds)', { mediaIds })
      .getMany();
  }

  async isAssignedToAnyBlog(mediaId: string) {
    return this.repository
      .createQueryBuilder('media')
      .innerJoin('media.blogMedia', 'blogMedia')
      .where('media.mediaId = :mediaId', { mediaId })
      .getExists();
  }

  async create(dto: MediaCreate) {
    const newMedia = this.repository.create(dto);
    return this.repository.save(newMedia);
  }

  async update(media: MediaEntity, dto: MediaUpdate) {
    this.repository.merge(media, dto);
    return this.repository.save(media);
  }

  async delete(mediaId: string) {
    return this.repository.softDelete({ mediaId });
  }

  async restore(mediaId: string) {
    return this.repository.restore({ mediaId });
  }

  // ====== Helper functions ======

  private createDetailQueryBuilder(): SelectQueryBuilder<MediaEntity> {
    return this.repository
      .createQueryBuilder('media')
      .addSelect(['media.createdAt', 'media.updatedAt']);
  }
}
