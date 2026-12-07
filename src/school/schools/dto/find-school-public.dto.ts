import { IsEnum } from 'class-validator';

import {
  BooleanField,
  StringArrayField,
  StringField,
} from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import {
  SchoolLevelEnum,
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

  @StringArrayField({
    description: 'school types; matches any of them',
    optional: true,
    example: [SchoolTypeEnum.PUBLIC],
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
