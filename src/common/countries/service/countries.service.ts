import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CountryRepository } from '@/common/countries/repository/countries.repository';
import type {
  CreateCountryDto,
  FindCountryDto,
  UpdateCountryDto,
} from '@/common/countries/dto';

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
    const existingCountry = await this.countryRepository.findOne({
      name: dto.name,
      iso2Code: dto.iso2Code,
      iso3Code: dto.iso3Code,
    });

    if (existingCountry !== null) {
      throw new ConflictException(
        `Country with same name, iso2Code or iso3Code already exists`,
      );
    }

    return await this.countryRepository.create(dto);
  }

  async update(countryId: number, dto: UpdateCountryDto) {
    const country = await this.countryRepository.findById(countryId);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.update(country, dto);
  }

  async activate(countryId: number) {
    const country = await this.countryRepository.findById(countryId);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.activate(country);
  }

  async deactivate(countryId: number) {
    const country = await this.countryRepository.findById(countryId);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.deactivate(country);
  }

  async delete(countryId: number) {
    const country = await this.countryRepository.findById(countryId);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.delete(country);
  }

  async restore(countryId: number) {
    const country = await this.countryRepository.findById(countryId, true);

    if (!country) {
      throw new NotFoundException('Country not found');
    }

    return this.countryRepository.restore(country);
  }
}
