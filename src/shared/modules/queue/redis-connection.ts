import type { ConnectionOptions } from 'bullmq';

import { env } from '@/env';

// Connection used by workers. Commands wait while Redis is reconnecting.
export const redisConnection: ConnectionOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
  db: env.REDIS_DB,
};

// Connection used by queues (producers). Adding a job fails right away while
// Redis is down instead of waiting, so a request that sends a notification
// never hangs on it - as recommended by the BullMQ production guide.
export const producerRedisConnection: ConnectionOptions = {
  ...redisConnection,
  enableOfflineQueue: false,
};
