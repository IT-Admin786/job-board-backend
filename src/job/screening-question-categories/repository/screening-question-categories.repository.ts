import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindScreeningQuestionCategoryDto } from '@/job/screening-question-categories/dto';
import { ScreeningQuestionCategoryEntity } from '@/job/screening-question-categories/entity';
import {
  ScreeningQuestionCategoryCreate,
  ScreeningQuestionCategoryFindOne,
  ScreeningQuestionCategoryUpdate,
} from '@/job/screening-question-categories/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionCategoryRepository {
  constructor(
    @InjectRepository(ScreeningQuestionCategoryEntity, 'postgres')
    private readonly repository: Repository<ScreeningQuestionCategoryEntity>,
  ) {}

  async findAll(dto: FindScreeningQuestionCategoryDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'screeningQuestionCategory',
    );

    if (dto.search) {
      queryBuilder.andWhere('screeningQuestionCategory.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'screeningQuestionCategory.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('screeningQuestionCategory.deactivatedAt IS NULL');
    }

    queryBuilder.orderBy('screeningQuestionCategory.name', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: ScreeningQuestionCategoryFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('screeningQuestionCategory')
      .andWhere('LOWER(screeningQuestionCategory.name) = LOWER(:name)', {
        name: dto.name,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'screeningQuestionCategory.screeningQuestionCategoryId <> :screeningQuestionCategoryId',
        { screeningQuestionCategoryId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    screeningQuestionCategoryId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { screeningQuestionCategoryId },
      withDeleted,
    });
  }

  async create(dto: ScreeningQuestionCategoryCreate) {
    const newScreeningQuestionCategory = this.repository.create(dto);
    return this.repository.save(newScreeningQuestionCategory);
  }

  async update(
    screeningQuestionCategory: ScreeningQuestionCategoryEntity,
    dto: ScreeningQuestionCategoryUpdate,
  ) {
    this.repository.merge(screeningQuestionCategory, dto);
    return this.repository.save(screeningQuestionCategory);
  }

  async deactivate(screeningQuestionCategory: ScreeningQuestionCategoryEntity) {
    screeningQuestionCategory.deactivatedAt = new Date();
    return this.repository.save(screeningQuestionCategory);
  }

  async activate(screeningQuestionCategory: ScreeningQuestionCategoryEntity) {
    screeningQuestionCategory.deactivatedAt = null;
    return this.repository.save(screeningQuestionCategory);
  }

  async delete(screeningQuestionCategoryId: string) {
    return this.repository.softDelete({ screeningQuestionCategoryId });
  }

  async restore(screeningQuestionCategoryId: string) {
    return this.repository.restore({ screeningQuestionCategoryId });
  }
}
