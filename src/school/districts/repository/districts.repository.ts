import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateDistrictDto,
  FindDistrictDto,
  UpdateDistrictDto,
} from '@/school/districts/dto';
import { DistrictEntity } from '@/school/districts/entity';
import { DistrictFindOne } from '@/school/districts/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class DistrictRepository {
  constructor(
    @InjectRepository(DistrictEntity, 'postgres')
    private readonly repository: Repository<DistrictEntity>,
  ) {}

  async findAll(dto: FindDistrictDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('district')
      .leftJoinAndSelect('district.address', 'address');

    if (dto.search) {
      queryBuilder.andWhere('district.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async exists(dto: DistrictFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('district');

    queryBuilder.where('district.name = :name', { name: dto.name });

    if (ignoreId) {
      queryBuilder.andWhere('district.districtId <> :districtId', {
        districtId: ignoreId,
      });
    }

    return queryBuilder.getExists();
  }

  async findById(districtId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        districtId,
      },
      relations: {
        address: true,
      },
      withDeleted,
    });
  }

  async create(dto: CreateDistrictDto) {
    const newDistrict = this.repository.create(dto);
    return this.repository.save(newDistrict);
  }

  async update(district: DistrictEntity, dto: UpdateDistrictDto) {
    this.repository.merge(district, dto);
    return this.repository.save(district);
  }

  async delete(districtId: string) {
    return this.repository.softDelete({ districtId });
  }

  async restore(districtId: string) {
    return this.repository.restore({ districtId });
  }
}
