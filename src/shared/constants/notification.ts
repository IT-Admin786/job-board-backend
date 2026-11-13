import type { DefaultJobOptions } from 'bullmq';

export const NOTIFICATION_QUEUE = 'notifications';

// DI token for the Record<NotificationChannelEnum, NotificationChannel> map
// the processor dispatches jobs with.
export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');

export const NOTIFICATION_JOB_OPTIONS: DefaultJobOptions = {
  // 1 try + 4 retries at 10s, 20s, 40s, 80s.
  attempts: 5,
  backoff: { type: 'exponential', delay: 10_000 },
  removeOnComplete: { count: 1000 },
  // Failed jobs are kept for a week so they can be inspected.
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};
