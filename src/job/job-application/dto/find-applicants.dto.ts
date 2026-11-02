import { IsEnum, NotEquals } from 'class-validator';

import {
  ApplicantSortByEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// search (inherited) matches the candidate's name or email.
export class FindApplicantsDto extends BaseFilterRequestDto {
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
  stage?: JobApplicationStatusEnum;

  @StringField({
    description: "matches the candidate's city, state or country",
    optional: true,
    example: 'Austin',
  })
  location?: string;

  @DateField({
    description: 'applied on or after this day; only the date part is used',
    optional: true,
    example: '2026-10-01',
  })
  dateFrom?: string;

  @DateField({
    description:
      'applied on or before this day (inclusive); only the date part is used',
    optional: true,
    example: '2026-10-31',
  })
  dateTo?: string;

  @StringField({
    description:
      'sort field; defaults to application date. candidate_name sorts by first, middle, then last name; current_stage follows the workflow order (applied, shortlisted, hired, rejected)',
    optional: true,
    example: ApplicantSortByEnum.APPLICATION_DATE,
    enum: ApplicantSortByEnum,
    default: ApplicantSortByEnum.APPLICATION_DATE,
  })
  @IsEnum(ApplicantSortByEnum)
  sortBy?: ApplicantSortByEnum;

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
