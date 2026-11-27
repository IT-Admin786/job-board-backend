import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindScreeningQuestionTypeOptionDto } from '@/job/screening-question-type-options/dto';
import { ScreeningQuestionTypeOptionEntity } from '@/job/screening-question-type-options/entity';
import {
  ScreeningQuestionTypeOptionCreate,
  ScreeningQuestionTypeOptionFindOne,
  ScreeningQuestionTypeOptionUpdate,
} from '@/job/screening-question-type-options/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionTypeOptionRepository {
  constructor(
    @InjectRepository(ScreeningQuestionTypeOptionEntity, 'postgres')
    private readonly repository: Repository<ScreeningQuestionTypeOptionEntity>,
  ) {}

  async findAll(dto: FindScreeningQuestionTypeOptionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'screeningQuestionTypeOption',
    );

    if (dto.screeningQuestionId) {
      queryBuilder.andWhere(
        'screeningQuestionTypeOption.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        '(screeningQuestionTypeOption.label ILIKE :search OR screeningQuestionTypeOption.value ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'screeningQuestionTypeOption.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere(
        'screeningQuestionTypeOption.deactivatedAt IS NULL',
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          screeningQuestion: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: ScreeningQuestionTypeOptionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('screeningQuestionTypeOption')
      .andWhere(
        'screeningQuestionTypeOption.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      )
      .andWhere('screeningQuestionTypeOption.value = :value', {
        value: dto.value,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'screeningQuestionTypeOption.screeningQuestionTypeOptionId <> :screeningQuestionTypeOptionId',
        { screeningQuestionTypeOptionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    screeningQuestionTypeOptionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        screeningQuestionTypeOptionId,
      },
      withDeleted,
    });
  }

  async create(dto: ScreeningQuestionTypeOptionCreate) {
    const newScreeningQuestionTypeOption = this.repository.create(dto);
    return this.repository.save(newScreeningQuestionTypeOption);
  }

  async update(
    screeningQuestionTypeOption: ScreeningQuestionTypeOptionEntity,
    dto: ScreeningQuestionTypeOptionUpdate,
  ) {
    this.repository.merge(screeningQuestionTypeOption, dto);
    return this.repository.save(screeningQuestionTypeOption);
  }

  async deactivate(
    screeningQuestionTypeOption: ScreeningQuestionTypeOptionEntity,
  ) {
    screeningQuestionTypeOption.deactivatedAt = new Date();
    return this.repository.save(screeningQuestionTypeOption);
  }

  async activate(
    screeningQuestionTypeOption: ScreeningQuestionTypeOptionEntity,
  ) {
    screeningQuestionTypeOption.deactivatedAt = null;
    return this.repository.save(screeningQuestionTypeOption);
  }

  async delete(screeningQuestionTypeOptionId: string) {
    return this.repository.softDelete({ screeningQuestionTypeOptionId });
  }

  async restore(screeningQuestionTypeOptionId: string) {
    return this.repository.restore({ screeningQuestionTypeOptionId });
  }
}
