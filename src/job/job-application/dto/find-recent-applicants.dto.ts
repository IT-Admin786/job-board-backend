import { IsEnum, NotEquals } from 'class-validator';

import {
  RecentApplicantSortByEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { StringField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) matches the candidate's name.
export class FindRecentApplicantsDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'job id',
    optional: true,
  })
  jobId?: string;

  @StringField({
    description: 'current application stage; draft is not accepted',
    optional: true,
    example: JobApplicationStatusEnum.APPLIED,
    enum: JobApplicationStatusEnum,
  })
  @IsEnum(JobApplicationStatusEnum)
  @NotEquals(JobApplicationStatusEnum.DRAFT)
  status?: JobApplicationStatusEnum;

  @StringField({
    description:
      'sort field; defaults to application date. candidate_name sorts by first, middle, then last name; current_stage follows the workflow order (applied, shortlisted, hired, rejected)',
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
