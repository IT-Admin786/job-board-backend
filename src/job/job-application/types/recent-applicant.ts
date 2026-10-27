import { JobApplicationStatusEnum } from '@/job/types';

export enum RecentApplicantSortByEnum {
  APPLICATION_DATE = 'application_date',
  CANDIDATE_NAME = 'candidate_name',
  JOB_TITLE = 'job_title',
  CURRENT_STAGE = 'current_stage',
}

export enum SortOrderEnum {
  ASC = 'ASC',
  DESC = 'DESC',
}

// Drafts are unsubmitted, so they are never applicants.
export const SUBMITTED_APPLICATION_STATUSES = Object.values(
  JobApplicationStatusEnum,
).filter((status) => status !== JobApplicationStatusEnum.DRAFT);

export type RecentApplicant = {
  jobApplicationId: string;
  candidateName: string | null;
  jobId: string;
  jobTitle: string;
  applicationDate: Date | null;
  currentStage: JobApplicationStatusEnum;
  assignedTeamMemberId: string | null;
  assignedTeamMember: string | null;
};
