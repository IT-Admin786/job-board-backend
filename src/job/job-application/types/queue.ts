export enum JobApplicationQueueActionEnum {
  // Fills the contact's blank fields and copies the application's lists:
  // a guest's existing contact, or the logged-in candidate.
  SYNC_CANDIDATE = 'sync-candidate',
  // Copies the application's lists to a contact just created from it.
  SYNC_CANDIDATE_CHILDREN = 'sync-candidate-children',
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
  [JobApplicationQueueActionEnum.SYNC_CANDIDATE]: SyncCandidateChildrenJobData;
  [JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN]: SyncCandidateChildrenJobData;
}
