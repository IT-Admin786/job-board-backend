import { JobStatusEnum } from '@/job/types';

export enum JobPerformanceSortByEnum {
  MOST_RECENT = 'most_recent',
  MOST_APPLICANTS = 'most_applicants',
  EXPIRING_SOON = 'expiring_soon',
  LAST_ACTIVITY = 'last_activity',
  LAST_APPLIED = 'last_applied',
}

export type JobPerformance = {
  jobId: string;
  title: string;
  slug: string;
  status: JobStatusEnum | null;
  totalApplicants: number;
  postedOn: Date | null;
  expiresAt: Date | null;
  lastActivityAt: Date | null;
  // Latest applied_at of the job's non-draft applications; null without any.
  lastAppliedAt: Date | null;
  // Null for a job posted without a school.
  school: { verifiedAt: Date | null } | null;
};
