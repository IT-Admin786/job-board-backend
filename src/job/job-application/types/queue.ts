import { SyncGuestCandidateParams } from './job-application.types';

export enum JobApplicationQueueActionEnum {
  SYNC_CANDIDATE_CHILDREN = 'sync-candidate-children',
}

export type JobApplicationActionPayloadTypes = SyncGuestCandidateParams;

// The application queue's jobs: each job name with the type of its payload.
export interface JobApplicationQueueJobs {
  [JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN]: SyncGuestCandidateParams;
}
