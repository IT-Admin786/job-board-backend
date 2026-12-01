// BullMQ job states reported by the bullmq_queue_jobs gauge.
export enum QueueJobStateEnum {
  WAITING = 'waiting',
  ACTIVE = 'active',
  DELAYED = 'delayed',
  PRIORITIZED = 'prioritized',
  WAITING_CHILDREN = 'waiting-children',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

// How a processed queue job ended.
export enum QueueJobResultEnum {
  COMPLETED = 'completed',
  FAILED = 'failed',
}

// Values reported by the db_pool_connections gauge.
export enum DbPoolConnectionStateEnum {
  // Connections open right now.
  TOTAL = 'total',
  IDLE = 'idle',
  // Queries waiting for a free connection.
  WAITING = 'waiting',
  // Most connections the pool may open.
  MAX = 'max',
}
