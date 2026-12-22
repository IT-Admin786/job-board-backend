export enum JobApplicationQueueActionEnum {
  SYNC_CANDIDATE_CHILDREN = 'sync-candidate-children',
  SYNC_CANDIDATE = 'sync-candidate',
}

// Ids only: the worker reloads the contact and application, so it syncs
// what's stored when it runs, not a copy serialized into Redis.
export type SyncCandidateChildrenJobData = {
  contactId: string;
  jobApplicationId: string;
};

export type JobApplicationActionPayloadTypes = SyncCandidateChildrenJobData;

// The application queue's jobs: each job name with the type of its payload.
export interface JobApplicationQueueJobs {
  [JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN]: SyncCandidateChildrenJobData;
  [JobApplicationQueueActionEnum.SYNC_CANDIDATE]: SyncCandidateChildrenJobData;
}
