import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { CreateCityDto, FindCityDto, UpdateCityDto } from '@/common/cities/dto';
import { CityRepository } from '@/common/cities/repository';

@Injectable()
export class CitiesService {
  constructor(private readonly cityRepository: CityRepository) {}

  async findAll(dto: FindCityDto) {
    const [cities, total] = await this.cityRepository.findAll(dto);

    return { data: cities, total };
  }

  async findById(cityId: number) {
    const city = await this.cityRepository.findById(cityId);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return city;
  }

  async create(dto: CreateCityDto) {
    const existingCity = await this.cityRepository.findOne({
      name: dto.name,
      code: dto.code,
    });

    if (existingCity !== null) {
      throw new ConflictException(
        `City with same name, or code already exists`,
      );
    }

    return await this.cityRepository.create(dto);
  }

  async update(cityId: number, dto: UpdateCityDto) {
    const city = await this.cityRepository.findById(cityId);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.update(city, dto);
  }

  async activate(cityId: number) {
    const city = await this.cityRepository.findById(cityId);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.activate(city);
  }

  async deactivate(cityId: number) {
    const city = await this.cityRepository.findById(cityId);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.deactivate(city);
  }

  async delete(cityId: number) {
    const city = await this.cityRepository.findById(cityId);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.delete(city);
  }

  async restore(cityId: number) {
    const city = await this.cityRepository.findById(cityId, true);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.restore(city);
  }
}
