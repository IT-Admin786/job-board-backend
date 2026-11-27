import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateScreeningQuestionOptionDto,
  FindScreeningQuestionOptionDto,
  UpdateScreeningQuestionOptionDto,
} from '@/job/screening-question-options/dto';
import { ScreeningQuestionOptionEntity } from '@/job/screening-question-options/entity';
import { ScreeningQuestionOptionFindOne } from '@/job/screening-question-options/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionOptionRepository {
  constructor(
    @InjectRepository(ScreeningQuestionOptionEntity, 'postgres')
    private readonly repository: Repository<ScreeningQuestionOptionEntity>,
  ) {}

  async findAll(dto: FindScreeningQuestionOptionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'screeningQuestionOption',
    );

    if (dto.screeningQuestionId) {
      queryBuilder.andWhere(
        'screeningQuestionOption.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        '(screeningQuestionOption.label ILIKE :search OR screeningQuestionOption.value ILIKE :search)',
        { search: `%${dto.search}%` },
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

  async findOne(dto: ScreeningQuestionOptionFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('screeningQuestionOption')
      .andWhere(
        'screeningQuestionOption.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      )
      .andWhere('screeningQuestionOption.value = :value', {
        value: dto.value,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'screeningQuestionOption.screeningQuestionOptionId <> :screeningQuestionOptionId',
        { screeningQuestionOptionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    screeningQuestionOptionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        screeningQuestionOptionId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateScreeningQuestionOptionDto) {
    const newScreeningQuestionOption = this.repository.create(dto);
    return this.repository.save(newScreeningQuestionOption);
  }

  async update(
    screeningQuestionOption: ScreeningQuestionOptionEntity,
    dto: UpdateScreeningQuestionOptionDto,
  ) {
    this.repository.merge(screeningQuestionOption, dto);
    return this.repository.save(screeningQuestionOption);
  }

  async delete(screeningQuestionOptionId: string) {
    return this.repository.softDelete({ screeningQuestionOptionId });
  }

  async restore(screeningQuestionOptionId: string) {
    return this.repository.restore({ screeningQuestionOptionId });
  }
}
