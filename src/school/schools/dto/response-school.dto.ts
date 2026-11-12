import { ApiProperty } from '@nestjs/swagger';

import { AddressResponseDto } from '@/school/addresses/dto';
import { DistrictResponseWithoutAddressDto } from '@/school/districts/dto';
import { DateField, StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class SchoolResponseDto extends BaseResponseDto {
  @StringField({ description: 'school id' })
  schoolId: string;

  @StringField({ description: 'district id' })
  districtId: string;

  @StringField({ description: 'name' })
  name: string;

  @StringField({ description: 'description', nullable: true })
  description: string | null;

  @StringField({ description: 'slug' })
  slug: string;

  @StringField({ description: 'website url', nullable: true })
  website: string | null;

  @StringField({ description: 'logo url', nullable: true })
  logoUrl: string | null;

  @DateField({
    description: 'marketing subscribed at',
    nullable: true,
  })
  marketingSubscribedAt: Date | null;

  @StringField({
    description: 'contact mobile',
    nullable: true,
  })
  contactMobile: string | null;

  @StringField({ description: 'address id', nullable: true })
  addressId: string | null;

  @DateField({
    description:
      'when staff verified the school; null for one an employer added',
    nullable: true,
  })
  verifiedAt: Date | null;

  @ApiProperty({ type: AddressResponseDto })
  address: AddressResponseDto;

  @ApiProperty({ type: DistrictResponseWithoutAddressDto })
  district: DistrictResponseWithoutAddressDto;
}
