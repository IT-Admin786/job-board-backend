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

// Redis pub/sub channels of the live notification stream are
// "<prefix>:contact:<contactId>" and "<prefix>:staff:<staffId>".
export const NOTIFICATION_STREAM_CHANNEL_PREFIX = 'notifications';

// DI tokens for the two Redis clients of the notification stream. A client
// that subscribes can't run other commands, so publishing needs its own.
export const NOTIFICATION_STREAM_PUBLISHER = Symbol(
  'NOTIFICATION_STREAM_PUBLISHER',
);
export const NOTIFICATION_STREAM_SUBSCRIBER = Symbol(
  'NOTIFICATION_STREAM_SUBSCRIBER',
);

// An idle stream sends a ping this often, so nginx and other proxies (60s
// idle timeout by default) don't close it.
export const NOTIFICATION_STREAM_HEARTBEAT_MS = 25_000;

// The server ends a stream after this long and the browser reconnects, which
// checks the login again - so a stream never outlives a logout, a
// deactivation or an expired access token by more than this.
export const NOTIFICATION_STREAM_MAX_LIFETIME_MS = 5 * 60_000;

// How long the browser waits before reconnecting a closed stream.
export const NOTIFICATION_STREAM_RETRY_MS = 2_000;

// A publish that Redis doesn't answer within this fails (and is logged), so a
// hung Redis never holds up marking a notification read.
export const NOTIFICATION_STREAM_COMMAND_TIMEOUT_MS = 2_000;

// A stream waits this long for its first unread count before it gives up on
// it and starts sending live events, so a slow database or Redis never keeps
// a tab silent.
export const NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS = 5_000;

// A failed SUBSCRIBE is tried again this often while the owner still has a
// stream open, so their tabs don't stay silent.
export const NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS = 5_000;

// Shutdown waits this long for a Redis connection to close cleanly before
// dropping it.
export const NOTIFICATION_STREAM_QUIT_TIMEOUT_MS = 2_000;
