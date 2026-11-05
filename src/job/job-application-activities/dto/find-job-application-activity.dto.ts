import { IsEnum } from 'class-validator';

import { SortOrderEnum } from '@/job/job-application/types';
import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) is not used; activities are listed by time only.
export class FindJobApplicationActivityDto extends BaseFilterRequestDto {
  @StringField({
    description: 'sort direction on the activity time; defaults to DESC',
    optional: true,
    example: SortOrderEnum.DESC,
    enum: SortOrderEnum,
    default: SortOrderEnum.DESC,
  })
  @IsEnum(SortOrderEnum)
  sortOrder?: SortOrderEnum;
}
