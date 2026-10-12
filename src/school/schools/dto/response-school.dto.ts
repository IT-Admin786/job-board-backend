import { ApiProperty } from '@nestjs/swagger';

import { DistrictResponseWithoutAddressDto } from '@/school/districts/dto';
import { DateField, StringField } from '@/shared/decorators';
import { BaseAddressResponseDto, BaseResponseDto } from '@/shared/dto';

export class SchoolResponseDto extends BaseResponseDto {
  @StringField({ description: 'school id' })
  schoolId: string;

  @StringField({ description: 'district id' })
  districtId: string;

  @StringField({ description: 'name' })
  name: string;

  @StringField({ description: 'description' })
  description: string | null;

  @StringField({ description: 'slug' })
  slug: string;

  @StringField({ description: 'website url' })
  website: string | null;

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
  address: Omit<BaseAddressResponseDto, 'label'>;

  @ApiProperty({})
  district: DistrictResponseWithoutAddressDto;
}
