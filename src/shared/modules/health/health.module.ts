import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';

import { env } from '@/env';
import { HEALTH_REDIS_CLIENT } from '@/shared/constants';
import { HealthController } from './health.controller';
import { RedisHealthIndicator } from './indicators/redis.health-indicator';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    RedisHealthIndicator,
    {
      // A dedicated client, so the readiness ping never shares a connection
      // with the BullMQ queues or workers.
      provide: HEALTH_REDIS_CLIENT,
      inject: [PinoLogger],
      useFactory: (logger: PinoLogger) => {
        const client = new Redis({
          host: env.REDIS_HOST,
          port: env.REDIS_PORT,
          password: env.REDIS_PASSWORD,
          db: env.REDIS_DB,
          // Fail the ping right away while disconnected instead of queueing it.
          enableOfflineQueue: false,
          maxRetriesPerRequest: 1,
        });

        logger.setContext('HealthRedisClient');

        // ioredis prints unhandled "error" events to the console. Reconnect
        // errors are already reported by the readiness check, so keep them
        // at debug level.
        client.on('error', (error) => {
          logger.debug({ err: error }, 'Health check Redis client error');
        });

        return client;
      },
    },
  ],
})
export class HealthModule {}
