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
    const coordinates: CoordinatesDto = {
      latitude: dto.latitude,
      longitude: dto.longitude,
    };
    const location = this.createLocationFromCoordinates(coordinates);

    return await this.addressRepository.create({
      ...dto,
      location,
    });
  }

  async update(addressId: string, dto: UpdateAddressDto) {
    const address = await this.findById(addressId);

    let location: PointType | null = null;

    if (dto.latitude && dto.longitude) {
      const coordinates: CoordinatesDto = {
        latitude: dto.latitude,
        longitude: dto.longitude,
      };

      location = this.createLocationFromCoordinates(coordinates);
    }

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

  createLocationFromCoordinates(coordinates: CoordinatesDto): PointType | null {
    if (
      coordinates.latitude === undefined ||
      coordinates.longitude === undefined
    )
      return null;

    return {
      type: 'Point',
      coordinates: [coordinates.longitude, coordinates.latitude],
    };
  }
}
