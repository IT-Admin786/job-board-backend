import { IsEnum } from 'class-validator';

import { SortOrderEnum } from '@/job/job-application/types';
import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) matches the note content.
export class FindJobApplicationNoteDto extends BaseFilterRequestDto {
  @StringField({
    description: 'sort direction on the creation time; defaults to DESC',
    optional: true,
    example: SortOrderEnum.DESC,
    enum: SortOrderEnum,
    default: SortOrderEnum.DESC,
  })
  @IsEnum(SortOrderEnum)
  sortOrder?: SortOrderEnum;
}
