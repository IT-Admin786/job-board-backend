import { JobApplicationStatusEnum } from '@/job/types';

export enum ApplicantSortByEnum {
  APPLICATION_DATE = 'application_date',
  CANDIDATE_NAME = 'candidate_name',
  EXPERIENCE = 'experience',
  CURRENT_STAGE = 'current_stage',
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
}
