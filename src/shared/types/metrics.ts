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
