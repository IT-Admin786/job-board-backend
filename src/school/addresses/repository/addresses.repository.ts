import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindAddressDto } from '@/school/addresses/dto';
import { AddressEntity } from '@/school/addresses/entity';
import { AddressCreate, AddressUpdate } from '@/school/addresses/types';
import { applyAddressFilters, paginate } from '@/shared/utils';

@Injectable()
export class AddressRepository {
  constructor(
    @InjectRepository(AddressEntity, 'postgres')
    private readonly repository: Repository<AddressEntity>,
  ) {}

  async findAll(dto: FindAddressDto) {
    const queryBuilder = this.repository.createQueryBuilder('address');

    applyAddressFilters(queryBuilder, 'address', dto, {
      hasLabel: false,
    });

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          city: true,
          state: true,
          country: true,
        },
      })
      .getManyAndCount();
  }

  async findById(addressId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        addressId,
      },
      withDeleted,
    });
  }

  async create(dto: AddressCreate) {
    const newAddress = this.repository.create(dto);
    return this.repository.save(newAddress);
  }

  async update(address: AddressEntity, dto: AddressUpdate) {
    this.repository.merge(address, dto);
    return this.repository.save(address);
  }

  async delete(addressId: string) {
    return this.repository.softDelete({ addressId });
  }

  async restore(addressId: string) {
    return this.repository.restore({ addressId });
  }
}
