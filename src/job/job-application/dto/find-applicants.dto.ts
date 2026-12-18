import { IsEnum, NotEquals } from 'class-validator';

import {
  ApplicantSortByEnum,
  ApplicationDateFilterEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import {
  BooleanField,
  DateField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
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
    description:
      "matches the candidate's city exactly, ignoring case and surrounding spaces; use a value from GET employer/jobs/applicants/locations",
    optional: true,
    example: 'Austin',
  })
  location?: string;

  @BooleanField({
    description: 'whether the candidate is authorized to work',
    optional: true,
    example: true,
  })
  isAuthorizedToWork?: boolean;

  @BooleanField({
    description: 'whether the candidate is willing to relocate',
    optional: true,
    example: true,
  })
  willingToRelocate?: boolean;

  @NumberField({
    description: 'minimum years of relevant experience (inclusive)',
    optional: true,
    minimum: 0,
    example: 0,
  })
  minYearsOfExperience?: number;

  @NumberField({
    description: 'maximum years of relevant experience (inclusive)',
    optional: true,
    minimum: 0,
    example: 20,
  })
  maxYearsOfExperience?: number;

  @StringField({
    description:
      "matches the title of the candidate's current job in their profile work history",
    optional: true,
    example: 'Teacher',
  })
  currentRole?: string;

  @StringField({
    description:
      'applied within this rolling window ending now; any (the default) applies no filter',
    optional: true,
    example: ApplicationDateFilterEnum.LAST_7_DAYS,
    enum: ApplicationDateFilterEnum,
    default: ApplicationDateFilterEnum.ANY,
  })
  @IsEnum(ApplicationDateFilterEnum)
  applicationDate?: ApplicationDateFilterEnum;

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
