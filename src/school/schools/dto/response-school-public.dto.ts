import { ApiProperty } from '@nestjs/swagger';

import { NumberField, StringField, UuidField } from '@/shared/decorators';
import { SchoolLevelEnum, SchoolTypeEnum } from '@/shared/types';

export class SchoolPublicAddressResponseDto {
  @UuidField({ description: 'address id' })
  addressId: string;

  @StringField({ description: 'city', example: 'Austin' })
  city: string;

  @StringField({ description: 'state', example: 'Texas' })
  state: string;

  @StringField({ description: 'state code', example: 'TX', nullable: true })
  stateCode: string | null;
}

export class SchoolPublicDistrictResponseDto {
  @UuidField({ description: 'district id' })
  districtId: string;

  @StringField({ description: 'district name' })
  name: string;
}

export class SchoolPublicResponseDto {
  @UuidField({ description: 'school id' })
  schoolId: string;

  @StringField({ description: 'name' })
  name: string;

  @StringField({ description: 'slug' })
  slug: string;

  @StringField({ description: 'description', nullable: true })
  description: string | null;

  @StringField({ description: 'website url', nullable: true })
  website: string | null;

  @StringField({ description: 'logo url', nullable: true })
  logoUrl: string | null;

  @StringField({ description: 'cover image url', nullable: true })
  coverImageUrl: string | null;

  @StringField({
    description: 'school type',
    nullable: true,
    enum: SchoolTypeEnum,
    example: SchoolTypeEnum.PUBLIC,
  })
  type: SchoolTypeEnum | null;

  @ApiProperty({
    description: 'grade levels the school serves',
    enum: SchoolLevelEnum,
    isArray: true,
    example: [SchoolLevelEnum.ELEMENTARY],
  })
  levels: SchoolLevelEnum[];

  @NumberField({ description: 'number of students', nullable: true })
  studentCount: number | null;

  @NumberField({ description: 'open jobs of the school', example: 4 })
  openJobsCount: number;

  @UuidField({ description: 'district id' })
  districtId: string;

  @UuidField({ description: 'address id', nullable: true })
  addressId: string | null;

  // null when the district is soft-deleted.
  @ApiProperty({ type: SchoolPublicDistrictResponseDto, nullable: true })
  district: SchoolPublicDistrictResponseDto | null;

  @ApiProperty({ type: SchoolPublicAddressResponseDto, nullable: true })
  address: SchoolPublicAddressResponseDto | null;
}

export class SchoolPublicSummaryResponseDto {
  @NumberField({ description: 'listed (verified) schools', example: 14 })
  totalSchools: number;

  @NumberField({ description: 'open jobs at listed schools', example: 62 })
  totalOpenJobs: number;
}

export class SchoolStateResponseDto {
  @StringField({ description: 'state', example: 'Texas' })
  state: string;

  @StringField({ description: 'state code', example: 'TX' })
  stateCode: string;
}
