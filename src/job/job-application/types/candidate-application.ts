import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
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

export type CandidateApplicationDetails = Omit<
  JobApplicationEntity,
  'yearsOfExperience'
> & {
  // Postgres decimals are returned as strings.
  yearsOfExperience: string | null;
  screeningQuestions: JobScreeningQuestionEntity[];
  timeline: JobApplicationActivityEntity[];
};
