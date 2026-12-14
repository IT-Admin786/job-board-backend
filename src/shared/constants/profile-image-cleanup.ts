import type { DefaultJobOptions } from 'bullmq';

export const PROFILE_IMAGE_CLEANUP_QUEUE = 'profile-image-cleanups';

// One job id: a trigger while a run is waiting adds nothing.
export const PROFILE_IMAGE_CLEANUP_JOB = 'process-due';

// Picks up retries and work left by a restart or a failed trigger.
export const PROFILE_IMAGE_CLEANUP_SWEEP_MS = 60_000;

// How many cleanups one run claims.
export const PROFILE_IMAGE_CLEANUP_BATCH = 20;

// How long a claimed cleanup is the worker's before it can be claimed again.
export const PROFILE_IMAGE_CLEANUP_LEASE_MS = 5 * 60_000;

// Retry delay after a failed deletion: doubles per attempt, up to a day.
export const PROFILE_IMAGE_CLEANUP_RETRY_MS = 60_000;
export const PROFILE_IMAGE_CLEANUP_MAX_RETRY_MS = 24 * 60 * 60_000;

export const PROFILE_IMAGE_CLEANUP_JOB_OPTIONS: DefaultJobOptions = {
  removeOnComplete: true,
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};
