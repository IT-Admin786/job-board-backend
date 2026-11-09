import { JobStatusEnum } from '@/job/types';

export enum JobPerformanceSortByEnum {
  MOST_RECENT = 'most_recent',
  MOST_APPLICANTS = 'most_applicants',
  EXPIRING_SOON = 'expiring_soon',
}

export type JobPerformance = {
  jobId: string;
  title: string;
  slug: string;
  status: JobStatusEnum | null;
  totalApplicants: number;
  postedOn: Date | null;
  expiresAt: Date | null;
};
