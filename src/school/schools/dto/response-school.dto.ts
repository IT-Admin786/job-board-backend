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

  @StringField({ description: 'description' })
  description: string;

  @StringField({ description: 'slug' })
  slug: string;

  @StringField({ description: 'website url' })
  website: string;

  @StringField({ description: 'logo url' })
  logoUrl: string | null;

  @DateField({
    description: 'marketing subscribed at',
  })
  marketingSubscribedAt: Date | null;

  @StringField({
    description: 'contact mobile',
  })
  contactMobile: string | null;

  @ApiProperty({})
  address: AddressResponseDto;

  @ApiProperty({})
  district: DistrictResponseWithoutAddressDto;
}
