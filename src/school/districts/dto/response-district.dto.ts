import { ApiProperty, OmitType } from '@nestjs/swagger';

import { AddressResponseDto } from '@/school/addresses/dto';
import { StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class DistrictResponseDto extends BaseResponseDto {
  @StringField({
    description: 'district id',
  })
  districtId: string;

  @StringField({
    description: 'address id',
  })
  addressId: string;

  @StringField({
    description: 'district name',
    example: 'Meridian district',
  })
  name: string;

  @ApiProperty({})
  address: AddressResponseDto;
}

export class DistrictResponseWithoutAddressDto extends OmitType(
  DistrictResponseDto,
  ['address'] as const,
) {}
