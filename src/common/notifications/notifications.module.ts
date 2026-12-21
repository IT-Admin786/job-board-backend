import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import Redis, { type RedisOptions } from 'ioredis';
import { PinoLogger } from 'nestjs-pino';

import { env } from '@/env';
import {
  NOTIFICATION_STREAM_COMMAND_TIMEOUT_MS,
  NOTIFICATION_STREAM_PUBLISHER,
  NOTIFICATION_STREAM_SUBSCRIBER,
} from '@/shared/constants';
import {
  NotificationsAdminController,
  NotificationsEmployerController,
  NotificationsPublicController,
} from './controller';
import { NotificationEntity } from './entity';
import { NotificationRepository } from './repository';
import { NotificationsService, NotificationStreamService } from './service';

// A Redis client for the notification stream. ioredis prints unhandled
// "error" events to the console and reconnects on its own, so errors are only
// logged.
const streamRedisClient =
  (name: string, options: RedisOptions) => (logger: PinoLogger) => {
    const client = new Redis({
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: env.REDIS_PASSWORD,
      db: env.REDIS_DB,
      ...options,
    });

    client.on('error', (error) => {
      logger.warn(
        { err: error, client: name },
        'Notification stream Redis error',
      );
    });

    return client;
  };

@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity], 'postgres')],
  controllers: [
    NotificationsAdminController,
    NotificationsEmployerController,
    NotificationsPublicController,
  ],
  providers: [
    {
      // Publishing fails right away while Redis is down, and after
      // NOTIFICATION_STREAM_COMMAND_TIMEOUT_MS while it doesn't answer, so
      // marking a notification read never hangs on it.
      provide: NOTIFICATION_STREAM_PUBLISHER,
      inject: [PinoLogger],
      useFactory: streamRedisClient('publisher', {
        enableOfflineQueue: false,
        commandTimeout: NOTIFICATION_STREAM_COMMAND_TIMEOUT_MS,
      }),
    },
    {
      // Subscribing waits for Redis, and ioredis subscribes again after a
      // reconnect.
      provide: NOTIFICATION_STREAM_SUBSCRIBER,
      inject: [PinoLogger],
      useFactory: streamRedisClient('subscriber', { enableOfflineQueue: true }),
    },
    NotificationsService,
    NotificationStreamService,
    NotificationRepository,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
