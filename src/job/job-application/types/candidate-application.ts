import { JobApplicationStatusEnum } from '@/job/types';

// Statuses a candidate can see; drafts aren't applications yet.
export type CandidateApplicationStatus = Exclude<
  JobApplicationStatusEnum,
  JobApplicationStatusEnum.DRAFT
>;

export type CandidateApplicationStatusCounts = Record<
  CandidateApplicationStatus,
  number
> & { all: number };

export interface CandidateApplicationStatusCountRow {
  status: CandidateApplicationStatus;
  count: string;
}
