import { IsEnum, IsInt } from 'class-validator';

import { IsOwnWebsiteDomain } from '@/school/schools/decorators';
import { POSTGRES_MAX_INT } from '@/shared/constants';
import {
  EmailField,
  NumberField,
  StringArrayField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import {
  SchoolGradeEnum,
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolTypeEnum,
} from '@/shared/types';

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
  @IsOwnWebsiteDomain()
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
    description: 'school sector: who runs and funds it',
    optional: true,
    example: SchoolSectorEnum.PUBLIC,
    enum: SchoolSectorEnum,
  })
  @IsEnum(SchoolSectorEnum)
  sector?: SchoolSectorEnum;

  @StringField({
    description: 'kind of school',
    optional: true,
    example: SchoolTypeEnum.TRADITIONAL,
    enum: SchoolTypeEnum,
  })
  @IsEnum(SchoolTypeEnum)
  type?: SchoolTypeEnum;

  @StringArrayField({
    description: 'grade levels the school serves',
    optional: true,
    nullable: true,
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

  @StringField({
    description: 'lowest grade the school teaches',
    optional: true,
    example: SchoolGradeEnum.KINDERGARTEN,
    enum: SchoolGradeEnum,
  })
  @IsEnum(SchoolGradeEnum)
  lowestGrade?: SchoolGradeEnum;

  @StringField({
    description: 'highest grade the school teaches',
    optional: true,
    example: SchoolGradeEnum.GRADE_8,
    enum: SchoolGradeEnum,
  })
  @IsEnum(SchoolGradeEnum)
  highestGrade?: SchoolGradeEnum;

  @EmailField({
    description: 'public contact email',
    example: 'office@meridian.example.com',
    optional: true,
  })
  contactEmail?: string;

  @UrlField({
    description: 'facebook page url',
    example: 'https://facebook.com/meridian',
    optional: true,
  })
  facebookUrl?: string;

  @UrlField({
    description: 'instagram profile url',
    example: 'https://instagram.com/meridian',
    optional: true,
  })
  instagramUrl?: string;

  @UrlField({
    description: 'linkedin page url',
    example: 'https://linkedin.com/school/meridian',
    optional: true,
  })
  linkedinUrl?: string;

  @UrlField({
    description: 'x (twitter) profile url',
    example: 'https://x.com/meridian',
    optional: true,
  })
  xUrl?: string;

  @UrlField({
    description: 'youtube channel url',
    example: 'https://youtube.com/@meridian',
    optional: true,
  })
  youtubeUrl?: string;
}
