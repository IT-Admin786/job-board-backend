import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindDistrictAddressDto } from '@/school/district-addresses/dto';
import { DistrictAddressEntity } from '@/school/district-addresses/entity';
import {
  DistrictAddressCreate,
  DistrictAddressFindOne,
  DistrictAddressUpdate,
} from '@/school/district-addresses/types';
import { applyAddressFilters, paginate } from '@/shared/utils';

@Injectable()
export class DistrictAddressRepository {
  constructor(
    @InjectRepository(DistrictAddressEntity, 'postgres')
    private readonly repository: Repository<DistrictAddressEntity>,
  ) {}

  async findAll(dto: FindDistrictAddressDto) {
    const queryBuilder = this.repository.createQueryBuilder('districtAddress');

    if (dto.districtId) {
      queryBuilder.andWhere('districtAddress.districtId = :districtId', {
        districtId: dto.districtId,
      });
    }

    applyAddressFilters(queryBuilder, 'districtAddress', dto);

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: DistrictAddressFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('districtAddress');

    queryBuilder.andWhere(
      'districtAddress.label ILIKE :label AND districtAddress.districtId = :districtId ',
      {
        label: dto.label,
        districtId: dto.districtId,
      },
    );

    if (ignoreId) {
      queryBuilder.andWhere(
        'districtAddress.districtAddressId <> :districtAddressId',
        {
          districtAddressId: ignoreId,
        },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(districtAddressId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        districtAddressId,
      },
      withDeleted,
    });
  }

  async create(dto: DistrictAddressCreate) {
    const newDistrictAddress = this.repository.create(dto);
    return this.repository.save(newDistrictAddress);
  }

  async update(
    districtAddress: DistrictAddressEntity,
    dto: DistrictAddressUpdate,
  ) {
    this.repository.merge(districtAddress, dto);
    return this.repository.save(districtAddress);
  }

  async delete(districtAddress: DistrictAddressEntity) {
    districtAddress.deletedAt = new Date();
    return this.repository.save(districtAddress);
  }

  async restore(districtAddress: DistrictAddressEntity) {
    districtAddress.deletedAt = null;
    return this.repository.save(districtAddress);
  }
}
