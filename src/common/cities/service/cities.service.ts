import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateCityDto, FindCityDto, UpdateCityDto } from '@/common/cities/dto';
import { CityRepository } from '@/common/cities/repository';
import { CityFindOne } from '@/common/cities/types';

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
    await this.checkExistingCity({
      name: dto.name,
      code: dto.code,
    });

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return await this.cityRepository.create({ ...dto, deactivatedAt });
  }

  async update(cityId: number, dto: UpdateCityDto) {
    const city = await this.findById(cityId);

    await this.checkExistingCity(
      {
        name: dto.name,
        code: dto.code,
      },
      city.cityId,
    );

    let deactivatedAt: Date | null = null;

    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        deactivatedAt = new Date();
      } else {
        deactivatedAt = null;
      }
    }

    return this.cityRepository.update(city, { ...dto, deactivatedAt });
  }

  async activate(cityId: number) {
    const city = await this.findById(cityId);
    return this.cityRepository.activate(city);
  }

  async deactivate(cityId: number) {
    const city = await this.findById(cityId);
    return this.cityRepository.deactivate(city);
  }

  async delete(cityId: number) {
    const city = await this.findById(cityId);
    return this.cityRepository.delete(city);
  }

  async restore(cityId: number) {
    const city = await this.cityRepository.findById(cityId, true);

    if (!city) {
      throw new NotFoundException('City not found');
    }

    return this.cityRepository.restore(city);
  }
  // ====== Helper functions ======

  async checkExistingCity(params: CityFindOne, ignoreId?: number) {
    const existingCity = await this.cityRepository.findOne(params, ignoreId);

    if (existingCity !== null) {
      throw new ConflictException(
        `City with same name, or code already exists`,
      );
    }
  }
}
