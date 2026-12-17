import { JobApplicationStatusEnum } from '@/job/types';

export enum ApplicantSortByEnum {
  APPLICATION_DATE = 'application_date',
  CANDIDATE_NAME = 'candidate_name',
  EXPERIENCE = 'experience',
  CURRENT_STAGE = 'current_stage',
}

// Application date filter: a rolling window ending now. ANY applies no
// filter.
export enum ApplicationDateFilterEnum {
  ANY = 'any',
  LAST_3_DAYS = 'last_3_days',
  LAST_7_DAYS = 'last_7_days',
  LAST_14_DAYS = 'last_14_days',
  LAST_30_DAYS = 'last_30_days',
}

export interface ApplicantNavigation {
  previousJobApplicationId: string | null;
  nextJobApplicationId: string | null;
  position: number | null;
  total: number;
}

// Raw row of the navigation window query; Postgres bigints come as strings.
export interface ApplicantNavigationRow {
  previousId: string | null;
  nextId: string | null;
  position: string;
  total: string;
}

// Raw grouped count row; Postgres bigints come as strings.
export interface ApplicantFilterCountRow<T> {
  value: T;
  count: string;
}

export interface ApplicantFilterCountRows {
  stage: ApplicantFilterCountRow<JobApplicationStatusEnum>[];
  isAuthorizedToWork: ApplicantFilterCountRow<boolean>[];
  willingToRelocate: ApplicantFilterCountRow<boolean>[];
  location: ApplicantFilterCountRow<string>[];
  applicationDate: ApplicantFilterCountRow<ApplicationDateFilterEnum>[];
}

// A city of the job's applicants, with its number of applicants.
export interface ApplicantLocation {
  city: string;
  count: number;
}

// count is a bigint string as the database returns it.
export interface ApplicantLocationRow extends Omit<ApplicantLocation, 'count'> {
  count: string;
}
