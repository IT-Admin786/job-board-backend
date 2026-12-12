import { IsEnum } from 'class-validator';

import {
  BooleanField,
  CoordinatesField,
  NumberField,
  StringArrayField,
  StringField,
} from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { CoordinatesDto } from '@/shared/dto/swagger';
import {
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolSortByEnum,
  SchoolTypeEnum,
} from '@/shared/types';

// search matches the school name, district name, city or state.
export class FindSchoolPublicDto extends BaseFilterRequestDto {
  @StringField({
    description: 'state code of the school address',
    optional: true,
    example: 'TX',
  })
  stateCode?: string;

  @StringField({
    description:
      'zip code of the school address; only schools in it are listed',
    optional: true,
    example: '77002',
  })
  zipCode?: string;

  @CoordinatesField({
    description: 'center of the location search in *latitude,longitude* format',
    example: '29.76,-95.37',
    optional: true,
    type: 'string',
  })
  coordinates?: CoordinatesDto;

  @NumberField({
    description:
      'radial distance (in miles) around coordinates; defaults to 25',
    example: 25,
    optional: true,
    minimum: 0,
  })
  radialDistanceInMiles?: number;

  @StringArrayField({
    description: 'school sectors; matches any of them',
    optional: true,
    example: [SchoolSectorEnum.PUBLIC],
  })
  @IsEnum(SchoolSectorEnum, { each: true })
  sectors?: SchoolSectorEnum[];

  @StringArrayField({
    description: 'school types; matches any of them',
    optional: true,
    example: [SchoolTypeEnum.CHARTER],
  })
  @IsEnum(SchoolTypeEnum, { each: true })
  types?: SchoolTypeEnum[];

  @StringArrayField({
    description: 'grade levels; matches a school serving any of them',
    optional: true,
    example: [SchoolLevelEnum.ELEMENTARY],
  })
  @IsEnum(SchoolLevelEnum, { each: true })
  levels?: SchoolLevelEnum[];

  @BooleanField({
    description: 'only schools with at least one open job',
    optional: true,
    example: false,
  })
  isHiringOnly?: boolean;

  @StringField({
    description: 'sort order; defaults to most open jobs',
    optional: true,
    example: SchoolSortByEnum.MOST_OPEN_JOBS,
    enum: SchoolSortByEnum,
    default: SchoolSortByEnum.MOST_OPEN_JOBS,
  })
  @IsEnum(SchoolSortByEnum)
  sortBy?: SchoolSortByEnum;
}
