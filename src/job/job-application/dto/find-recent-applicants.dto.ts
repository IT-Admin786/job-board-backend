import { OmitType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsInt, Max, Min } from 'class-validator';

import {
  RecentApplicantSortByEnum,
  SortOrderEnum,
  SUBMITTED_APPLICATION_STATUSES,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { MAX_PAGE_LIMIT } from '@/shared/constants';
import { NumberField, StringField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) matches the candidate's name. page and limit are
// redeclared to reject out-of-range values instead of silently clamping them.
export class FindRecentApplicantsDto extends OmitType(BaseFilterRequestDto, [
  'page',
  'limit',
] as const) {
  @NumberField({
    description: 'page of the data',
    example: 1,
    default: 1,
    optional: true,
  })
  @IsInt()
  @Min(1)
  page?: number;

  @NumberField({
    description: `limit of data per page (max ${MAX_PAGE_LIMIT})`,
    example: 10,
    default: 10,
    optional: true,
  })
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_LIMIT)
  limit?: number;

  @UuidField({
    description: 'job id',
    optional: true,
  })
  jobId?: string;

  @StringField({
    description: 'current application stage',
    optional: true,
    example: JobApplicationStatusEnum.APPLIED,
    enum: SUBMITTED_APPLICATION_STATUSES,
  })
  @IsIn(SUBMITTED_APPLICATION_STATUSES)
  status?: JobApplicationStatusEnum;

  @StringField({
    description: 'sort field; defaults to application date',
    optional: true,
    example: RecentApplicantSortByEnum.APPLICATION_DATE,
    enum: RecentApplicantSortByEnum,
    default: RecentApplicantSortByEnum.APPLICATION_DATE,
  })
  @IsEnum(RecentApplicantSortByEnum)
  sortBy?: RecentApplicantSortByEnum;

  @StringField({
    description: 'sort direction; defaults to DESC',
    optional: true,
    example: SortOrderEnum.DESC,
    enum: SortOrderEnum,
    default: SortOrderEnum.DESC,
  })
  @IsEnum(SortOrderEnum)
  sortOrder?: SortOrderEnum;
}
