import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { producerRedisConnection } from './redis-connection';

// Shared Redis connection for every BullMQ queue. Feature modules register
// their own queue with BullModule.registerQueue(), and their processors pass
// redisConnection so workers keep the default (waiting) connection.
@Module({
  imports: [BullModule.forRoot({ connection: producerRedisConnection })],
})
export class QueueModule {}
