import type { CreateJobApplicationDto } from '@/job/job-application/dto';
import type { JobApplicationEntity } from '@/job/job-application/entity';
import type { JobEntity } from '@/job/jobs/entity';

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

// Response shape: entity fields renamed for the dashboard, plus names
// built from the candidate's name parts.
export type RecentApplicant = Pick<JobApplicationEntity, 'jobApplicationId'> &
  Pick<CreateJobApplicationDto, 'jobId'> & {
    candidateName: string | null;
    job: JobEntity;
    applicationDate: JobApplicationEntity['appliedAt'];
    currentStage: JobApplicationEntity['status'];
  };
