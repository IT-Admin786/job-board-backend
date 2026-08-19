import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateDistrictAddressDto,
  FindDistrictAddressDto,
  UpdateDistrictAddressDto,
} from '@/school/district-addresses/dto';
import { DistrictAddressRepository } from '@/school/district-addresses/repository';
import { DistrictAddressFindOne } from '@/school/district-addresses/types';
import { CoordinateType, PointType } from '@/shared/types';

@Injectable()
export class DistrictAddressesService {
  constructor(
    private readonly districtAddressRepository: DistrictAddressRepository,
  ) {}

  async findAll(dto: FindDistrictAddressDto) {
    const [districtAddresses, total] =
      await this.districtAddressRepository.findAll(dto);

    return { data: districtAddresses, total };
  }

  async findById(districtAddressId: string) {
    const districtAddress =
      await this.districtAddressRepository.findById(districtAddressId);

    if (!districtAddress) {
      throw new NotFoundException('District address not found');
    }

    return districtAddress;
  }

  async create(dto: CreateDistrictAddressDto) {
    await this.checkExistingDistrictAddress({
      label: dto.label,
      districtId: dto.districtId,
    });

    const location = this.createLocationFromCoordinates(dto.coordinates);

    return await this.districtAddressRepository.create({
      ...dto,
      location,
    });
  }

  async update(districtAddressId: string, dto: UpdateDistrictAddressDto) {
    const districtAddress = await this.findById(districtAddressId);

    await this.checkExistingDistrictAddress(
      {
        label: dto.label ?? districtAddress.label,
        districtId: dto.districtId ?? districtAddress.districtId,
      },
      districtAddress.districtAddressId,
    );

    const location = dto.coordinates
      ? this.createLocationFromCoordinates(dto.coordinates)
      : districtAddress.location;

    return this.districtAddressRepository.update(districtAddress, {
      ...dto,
      location,
    });
  }

  async delete(districtAddressId: string) {
    const districtAddress = await this.findById(districtAddressId);
    return this.districtAddressRepository.delete(districtAddress);
  }

  async restore(districtAddressId: string) {
    const districtAddress = await this.districtAddressRepository.findById(
      districtAddressId,
      true,
    );

    if (!districtAddress) {
      throw new NotFoundException('District address not found');
    }

    return this.districtAddressRepository.restore(districtAddress);
  }

  // ====== Helper functions ======

  async checkExistingDistrictAddress(
    params: DistrictAddressFindOne,
    ignoreId?: string,
  ) {
    const existingDistrictAddress =
      await this.districtAddressRepository.findOne(params, ignoreId);

    if (existingDistrictAddress !== null) {
      throw new ConflictException(
        `District address with same label already exists for this district`,
      );
    }
  }

  createLocationFromCoordinates(
    coordinates: CoordinateType | null,
  ): PointType | null {
    if (!coordinates) return null;

    return {
      type: 'Point',
      coordinates,
    };
  }
}
