import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateLanguageDto,
  FindLanguageDto,
  UpdateLanguageDto,
} from '@/common/languages/dto';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguageFindOne } from '@/common/languages/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class LanguageRepository {
  constructor(
    @InjectRepository(LanguageEntity, 'postgres')
    private readonly repository: Repository<LanguageEntity>,
  ) {}

  async findAll(dto: FindLanguageDto) {
    const queryBuilder = this.repository.createQueryBuilder('language');

    if (dto.search) {
      queryBuilder.andWhere('language.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT);

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).limit(limit);
    }

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: LanguageFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder = this.repository.createQueryBuilder('language');

    if (dto.name) {
      queryBuilder.orWhere('language.name ILIKE :name', { name: dto.name });
    }

    if (ignoreId) {
      queryBuilder.andWhere('language.languageId <> :languageId', {
        languageId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(languageId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        languageId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateLanguageDto) {
    const newLanguage = this.repository.create(dto);
    return this.repository.save(newLanguage);
  }

  async update(language: LanguageEntity, dto: UpdateLanguageDto) {
    this.repository.merge(language, dto);
    return this.repository.save(language);
  }

  async delete(language: LanguageEntity) {
    language.deletedAt = new Date();
    return this.repository.save(language);
  }

  async restore(language: LanguageEntity) {
    language.deletedAt = null;
    return this.repository.save(language);
  }
}
