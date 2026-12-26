import type { DefaultJobOptions } from 'bullmq';

export const EMAIL_CHANGE_NOTICE_QUEUE = 'email-change-notices';

export const EMAIL_CHANGE_NOTICE_JOB = 'send-pending';

// Picks up notices left by a restart or a failed enqueue.
export const EMAIL_CHANGE_NOTICE_SWEEP_MS = 60_000;

export const EMAIL_CHANGE_NOTICE_JOB_OPTIONS: DefaultJobOptions = {
  removeOnComplete: true,
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};
