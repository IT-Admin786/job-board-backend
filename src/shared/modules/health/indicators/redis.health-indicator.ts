import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import type Redis from 'ioredis';

import {
  HEALTH_CHECK_TIMEOUT_MS,
  HEALTH_REDIS_CLIENT,
} from '@/shared/constants';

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

  async onModuleDestroy() {
    await this.redis.quit();
  }

  private async pingWithTimeout() {
    let timer: NodeJS.Timeout | undefined;

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error(
              `Redis ping timed out after ${HEALTH_CHECK_TIMEOUT_MS}ms`,
            ),
          ),
        HEALTH_CHECK_TIMEOUT_MS,
      );
    });

    try {
      await Promise.race([this.redis.ping(), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }
}
