import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import {
  CreateStateDto,
  FindStateDto,
  UpdateStateDto,
} from '@/common/states/dto';
import { StateEntity } from '@/common/states/entity';
import { StateFindOne } from '@/common/states/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';
import { ActiveStatusEnum } from '@/shared/types';

@Injectable()
export class StateRepository {
  constructor(
    @InjectRepository(StateEntity, 'postgres')
    private readonly repository: Repository<StateEntity>,
  ) {}

  async findAll(dto: FindStateDto) {
    const queryBuilder = this.repository.createQueryBuilder('state');

    if (dto.search) {
      queryBuilder.andWhere('state.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    if (dto.code) {
      queryBuilder.andWhere('state.code = :code', {
        code: dto.code,
      });
    }

    if (dto.countryId) {
      queryBuilder.andWhere('state.countryId = :countryId', {
        countryId: dto.countryId,
      });
    }

    if (dto.activeStatus === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('state.deactivatedAt IS NOT NULL');
    } else if (dto.activeStatus !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('state.deactivatedAt IS NULL');
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT);

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).limit(limit);
    }

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: StateFindOne, ignoreId?: number) {
    if (!dto.name && !dto.code) return null;

    const queryBuilder = this.repository.createQueryBuilder('state');

    queryBuilder.where(
      new Brackets((qb) => {
        if (dto.name) {
          qb.orWhere('state.name ILIKE :name', { name: dto.name });
        }

        if (dto.code) {
          qb.orWhere('state.code ILIKE :code', {
            code: dto.code,
          });
        }
      }),
    );

    if (ignoreId) {
      queryBuilder.andWhere('state.stateId <> :stateId', {
        stateId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(stateId: number, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        stateId: stateId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateStateDto) {
    const newState = this.repository.create(dto);
    return this.repository.save(newState);
  }

  async update(state: StateEntity, dto: UpdateStateDto) {
    this.repository.merge(state, dto);
    return this.repository.save(state);
  }

  async deactivate(state: StateEntity) {
    state.deactivatedAt = new Date();
    return this.repository.save(state);
  }

  async activate(state: StateEntity) {
    state.deactivatedAt = null;
    return this.repository.save(state);
  }

  async delete(state: StateEntity) {
    state.deletedAt = new Date();
    return this.repository.save(state);
  }

  async restore(state: StateEntity) {
    state.deletedAt = null;
    return this.repository.save(state);
  }
}
