import { ApiProperty } from '@nestjs/swagger';

import { AddressResponseDto } from '@/school/addresses/dto';
import { DistrictResponseWithoutAddressDto } from '@/school/districts/dto';
import {
  DateField,
  NumberField,
  StringField,
  UrlField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import {
  SchoolGradeEnum,
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolTypeEnum,
} from '@/shared/types';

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

  @StringField({
    description: 'school sector: who runs and funds it',
    nullable: true,
    enum: SchoolSectorEnum,
    example: SchoolSectorEnum.PUBLIC,
  })
  sector: SchoolSectorEnum | null;

  @StringField({
    description: 'kind of school',
    nullable: true,
    enum: SchoolTypeEnum,
    example: SchoolTypeEnum.TRADITIONAL,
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

  @StringField({ description: 'cover image url', nullable: true })
  coverImageUrl: string | null;

  @StringField({
    description: 'lowest grade the school teaches',
    nullable: true,
    enum: SchoolGradeEnum,
    example: SchoolGradeEnum.KINDERGARTEN,
  })
  lowestGrade: SchoolGradeEnum | null;

  @StringField({
    description: 'highest grade the school teaches',
    nullable: true,
    enum: SchoolGradeEnum,
    example: SchoolGradeEnum.GRADE_8,
  })
  highestGrade: SchoolGradeEnum | null;

  @StringField({ description: 'public contact email', nullable: true })
  contactEmail: string | null;

  @UrlField({ description: 'facebook page url', nullable: true })
  facebookUrl: string | null;

  @UrlField({ description: 'instagram profile url', nullable: true })
  instagramUrl: string | null;

  @UrlField({ description: 'linkedin page url', nullable: true })
  linkedinUrl: string | null;

  @UrlField({ description: 'x (twitter) profile url', nullable: true })
  xUrl: string | null;

  @UrlField({ description: 'youtube channel url', nullable: true })
  youtubeUrl: string | null;

  @ApiProperty({ type: AddressResponseDto })
  address: AddressResponseDto;

  @ApiProperty({ type: DistrictResponseWithoutAddressDto })
  district: DistrictResponseWithoutAddressDto;
}
