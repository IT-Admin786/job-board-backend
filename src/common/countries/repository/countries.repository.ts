import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import type {
  CreateCountryDto,
  FindCountryDto,
  UpdateCountryDto,
} from '@/common/countries/dto';
import { CountryEntity } from '@/common/countries/entity';
import { CountryFindOne } from '@/common/countries/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';
import { ActiveStatusEnum } from '@/shared/types';

@Injectable()
export class CountryRepository {
  constructor(
    @InjectRepository(CountryEntity, 'postgres')
    private readonly repository: Repository<CountryEntity>,
  ) {}

  async findAll(dto: FindCountryDto) {
    const queryBuilder = this.repository.createQueryBuilder('country');

    if (dto.search) {
      queryBuilder.andWhere('country.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    if (dto.iso2Code) {
      queryBuilder.andWhere('country.iso2Code ILIKE :iso2Code', {
        iso2Code: dto.iso2Code,
      });
    }

    if (dto.iso3Code) {
      queryBuilder.andWhere('country.iso3Code ILIKE :iso3Code', {
        iso3Code: dto.iso3Code,
      });
    }

    if (dto.phoneCode) {
      queryBuilder.andWhere('country.phoneCode = :phoneCode', {
        phoneCode: dto.phoneCode,
      });
    }

    if (dto.currencyCode) {
      queryBuilder.andWhere('country.currencyCode ILIKE :currencyCode', {
        currencyCode: dto.currencyCode,
      });
    }

    if (dto.activeStatus === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('country.deactivatedAt IS NOT NULL');
    } else if (dto.activeStatus !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('country.deactivatedAt IS NULL');
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT);

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).limit(limit);
    }

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: CountryFindOne, ignoreId?: number) {
    if (!dto.name && !dto.iso2Code && !dto.iso3Code) return null;

    const queryBuilder = this.repository.createQueryBuilder('country');

    queryBuilder.where(
      new Brackets((qb) => {
        if (dto.name) {
          qb.orWhere('country.name ILIKE :name', { name: dto.name });
        }

        if (dto.iso2Code) {
          qb.orWhere('country.iso2Code ILIKE :iso2Code', {
            iso2Code: dto.iso2Code,
          });
        }

        if (dto.iso3Code) {
          qb.orWhere('country.iso3Code ILIKE :iso3Code', {
            iso3Code: dto.iso3Code,
          });
        }
      }),
    );

    if (ignoreId) {
      queryBuilder.andWhere('country.countryId <> :countryId', {
        countryId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(countryId: number, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        countryId: countryId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateCountryDto) {
    const newCountry = this.repository.create(dto);
    return this.repository.save(newCountry);
  }

  async update(country: CountryEntity, dto: UpdateCountryDto) {
    this.repository.merge(country, dto);
    return this.repository.save(country);
  }

  async deactivate(country: CountryEntity) {
    country.deactivatedAt = new Date();
    return this.repository.save(country);
  }

  async activate(country: CountryEntity) {
    country.deactivatedAt = null;
    return this.repository.save(country);
  }

  async delete(country: CountryEntity) {
    country.deletedAt = new Date();
    return this.repository.save(country);
  }

  async restore(country: CountryEntity) {
    country.deletedAt = null;
    return this.repository.save(country);
  }
}
