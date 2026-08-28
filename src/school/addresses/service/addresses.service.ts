import { Injectable, NotFoundException } from '@nestjs/common';

import {
  CreateAddressDto,
  FindAddressDto,
  UpdateAddressDto,
} from '@/school/addresses/dto';
import { AddressRepository } from '@/school/addresses/repository';
import { CoordinatesDto } from '@/shared/dto/swagger';
import { PointType } from '@/shared/types';

@Injectable()
export class AddressesService {
  constructor(private readonly addressRepository: AddressRepository) {}

  async findAll(dto: FindAddressDto) {
    const [addresses, total] = await this.addressRepository.findAll(dto);

    return { data: addresses, total };
  }

  async findById(addressId: string) {
    const address = await this.addressRepository.findById(addressId);

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return address;
  }

  async create(dto: CreateAddressDto) {
    const location = this.createLocationFromCoordinates(dto.coordinates);

    return await this.addressRepository.create({
      ...dto,
      location,
    });
  }

  async update(addressId: string, dto: UpdateAddressDto) {
    const address = await this.findById(addressId);

    const location = dto.coordinates
      ? this.createLocationFromCoordinates(dto.coordinates)
      : address.location;

    return this.addressRepository.update(address, {
      ...dto,
      location,
    });
  }

  async delete(addressId: string) {
    return this.addressRepository.delete(addressId);
  }

  async restore(addressId: string) {
    const address = await this.addressRepository.findById(addressId, true);

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return this.addressRepository.restore(addressId);
  }

  // ====== Helper functions ======

  createLocationFromCoordinates(coordinates: CoordinatesDto): PointType {
    return {
      type: 'Point',
      coordinates: [coordinates.longitude, coordinates.latitude],
    };
  }
}
