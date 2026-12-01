import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import type Redis from 'ioredis';

import {
  HEALTH_CHECK_TIMEOUT_MS,
  HEALTH_REDIS_CLIENT,
} from '@/shared/constants';
import { withTimeout } from '@/shared/utils';

// Pings Redis (which backs the BullMQ queues) for the readiness check.
@Injectable()
export class RedisHealthIndicator implements OnModuleDestroy {
  constructor(
    @Inject(HEALTH_REDIS_CLIENT) private readonly redis: Redis,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  async pingCheck<const Key extends string>(key: Key) {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.pingWithTimeout();

      return indicator.up();
    } catch (error) {
      return indicator.down({
        message: error instanceof Error ? error.message : 'Redis ping failed',
      });
    }
  }

  // disconnect(), not quit(): quit() waits for Redis to reply, and with
  // enableOfflineQueue off it throws while reconnecting, which would abort
  // Nest's shutdown. This client only sends PING, so nothing is lost.
  onModuleDestroy() {
    this.redis.disconnect();
  }

  private async pingWithTimeout() {
    await withTimeout(
      this.redis.ping(),
      HEALTH_CHECK_TIMEOUT_MS,
      `Redis ping timed out after ${HEALTH_CHECK_TIMEOUT_MS}ms`,
    );
  }
}
