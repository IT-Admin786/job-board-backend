import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type {
  CreateCountryDto,
  FindCountryDto,
  UpdateCountryDto,
} from '@/common/countries/dto';
import { CountryRepository } from '@/common/countries/repository';
import { CountryFindOne } from '@/common/countries/types';

@Injectable()
export class CountriesService {
  constructor(private readonly countryRepository: CountryRepository) {}

  async findAll(dto: FindCountryDto) {
    const [countries, total] = await this.countryRepository.findAll(dto);

    return { data: countries, total };
  }

  async findById(countryId: number) {
    const country = await this.countryRepository.findById(countryId);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return country;
  }

  async create(dto: CreateCountryDto) {
    await this.checkExistingCountry({
      name: dto.name,
      iso2Code: dto.iso2Code,
      iso3Code: dto.iso3Code,
    });

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return await this.countryRepository.create({
      ...dto,
      deactivatedAt,
    });
  }

  async update(countryId: number, dto: UpdateCountryDto) {
    const country = await this.findById(countryId);

    await this.checkExistingCountry(
      {
        name: dto.name,
        iso2Code: dto.iso2Code,
        iso3Code: dto.iso3Code,
      },
      country.countryId,
    );

    let deactivatedAt: Date | null = country.deactivatedAt;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return this.countryRepository.update(country, { ...dto, deactivatedAt });
  }

  async activate(countryId: number) {
    const country = await this.findById(countryId);
    return this.countryRepository.activate(country);
  }

  async deactivate(countryId: number) {
    const country = await this.findById(countryId);
    return this.countryRepository.deactivate(country);
  }

  async delete(countryId: number) {
    const country = await this.findById(countryId);
    return this.countryRepository.delete(country);
  }

  async restore(countryId: number) {
    const country = await this.countryRepository.findById(countryId, true);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.restore(country);
  }

  // ====== Helper functions ======

  async checkExistingCountry(params: CountryFindOne, ignoreId?: number) {
    const existingCountry = await this.countryRepository.findOne(
      params,
      ignoreId,
    );

    if (existingCountry !== null) {
      throw new ConflictException(
        `Country with same name, iso2Code or iso3Code already exists`,
      );
    }
  }
}
