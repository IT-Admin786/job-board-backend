import { JobEntity } from '@/job/jobs/entity';

export type JobDetail = JobEntity & {
  similarJobs: JobEntity[];
  applicantsCount: number;
};

export type JobPublicDetail = JobDetail & {
  isApplied: boolean;
};
