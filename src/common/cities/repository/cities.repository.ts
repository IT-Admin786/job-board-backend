import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CityEntity } from '@/common/cities/entities';
import { CreateCityDto, FindCityDto, UpdateCityDto } from '@/common/cities/dto';
import { ActiveStatusEnum } from '@/shared/types';
import { CityFindOne } from '@/common/cities/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class CityRepository {
  constructor(
    @InjectRepository(CityEntity, 'postgres')
    private readonly repository: Repository<CityEntity>,
  ) {}

  async findAll(dto: FindCityDto) {
    const queryBuilder = this.repository.createQueryBuilder('city');

    if (dto.search) {
      queryBuilder.andWhere('city.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    if (dto.code) {
      queryBuilder.andWhere('city.code = :code', {
        code: dto.code,
      });
    }

    if (dto.stateId) {
      queryBuilder.andWhere('city.stateId = :stateId', {
        stateId: dto.stateId,
      });
    }

    if (dto.activeStatus === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('city.deactivatedAt IS NOT NULL');
    } else if (dto.activeStatus !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('city.deactivatedAt IS NULL');
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT);

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).limit(limit);
    }

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: CityFindOne) {
    const queryBuilder = this.repository.createQueryBuilder('city');

    if (dto.name) {
      queryBuilder.orWhere('city.name ILIKE :name', { name: dto.name });
    }

    if (dto.code) {
      queryBuilder.orWhere('city.code ILIKE :code', {
        code: dto.code,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(cityId: number, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        cityId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateCityDto) {
    const newCity = this.repository.create(dto);
    return this.repository.save(newCity);
  }

  async update(city: CityEntity, dto: UpdateCityDto) {
    this.repository.merge(city, dto);
    return this.repository.save(city);
  }

  async deactivate(city: CityEntity) {
    city.deactivatedAt = new Date();
    return this.repository.save(city);
  }

  async activate(city: CityEntity) {
    city.deactivatedAt = null;
    return this.repository.save(city);
  }

  async delete(city: CityEntity) {
    city.deletedAt = new Date();
    return this.repository.save(city);
  }

  async restore(city: CityEntity) {
    city.deletedAt = null;
    return this.repository.save(city);
  }
}
