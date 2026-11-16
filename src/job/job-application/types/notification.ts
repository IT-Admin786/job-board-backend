import type { JobApplicationStatusEnum } from '@/job/types';

// Snapshot of the application the job application notifications render.
export type JobApplicationNotificationInput = {
  jobApplicationId: string;
  jobId: string;
  jobTitle: string;
  candidateName: string;
};

export type JobApplicationStatusNotificationInput =
  JobApplicationNotificationInput & {
    status: JobApplicationStatusEnum;
  };
