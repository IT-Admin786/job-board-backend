import { JobEntity } from '@/job/jobs/entity';

export type JobDetail = JobEntity & {
  similarJobs: JobEntity[];
  applicantsCount: number;
  isApplied: boolean;
};
