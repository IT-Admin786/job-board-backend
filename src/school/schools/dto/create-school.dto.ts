import { IsEnum, IsInt } from 'class-validator';

import { POSTGRES_MAX_INT } from '@/shared/constants';
import {
  NumberField,
  StringArrayField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { SchoolLevelEnum, SchoolTypeEnum } from '@/shared/types';

export class CreateSchoolDto {
  @UuidField({ description: 'district id' })
  districtId: string;

  @StringField({ description: 'school name', example: 'Meridian School 1' })
  name: string;

  @StringField({
    description: 'description',
    optional: true,
    example: 'Put anything',
  })
  description?: string;

  @StringField({ description: 'slug', example: 'meridian-school-1' })
  slug: string;

  @UrlField({
    description: 'website',
    example: 'https://example.com',
    optional: true,
  })
  website?: string;

  @UrlField({
    description: 'logo url',
    example: 'https://example.com',
    optional: true,
  })
  logoUrl?: string;

  @StringField({
    description: 'contact mobile',
    example: '9988776633',
    optional: true,
  })
  contactMobile?: string;

  @UuidField({ description: 'address id', optional: true })
  addressId?: string;

  @StringField({
    description: 'school type',
    optional: true,
    example: SchoolTypeEnum.PUBLIC,
    enum: SchoolTypeEnum,
  })
  @IsEnum(SchoolTypeEnum)
  type?: SchoolTypeEnum;

  @StringArrayField({
    description: 'grade levels the school serves',
    optional: true,
    example: [SchoolLevelEnum.ELEMENTARY, SchoolLevelEnum.MIDDLE],
  })
  @IsEnum(SchoolLevelEnum, { each: true })
  levels?: SchoolLevelEnum[] | null;

  @NumberField({
    description: 'number of students',
    optional: true,
    example: 540,
    minimum: 0,
    maximum: POSTGRES_MAX_INT,
  })
  @IsInt()
  studentCount?: number;

  @UrlField({
    description: 'cover image url',
    example: 'https://example.com/cover.png',
    optional: true,
  })
  coverImageUrl?: string;
}
