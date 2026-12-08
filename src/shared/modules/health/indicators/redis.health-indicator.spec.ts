import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import type Redis from 'ioredis';

import { HEALTH_REDIS_CLIENT } from '@/shared/constants';
import { RedisHealthIndicator } from './redis.health-indicator';

describe('RedisHealthIndicator', () => {
  let indicator: RedisHealthIndicator;
  let redis: DeepMocked<Redis>;

  beforeEach(async () => {
    redis = createMock<Redis>();

    const module = await Test.createTestingModule({
      providers: [
        RedisHealthIndicator,
        HealthIndicatorService,
        { provide: HEALTH_REDIS_CLIENT, useValue: redis },
      ],
    }).compile();

    indicator = module.get(RedisHealthIndicator);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('reports up when Redis answers the ping', async () => {
    redis.ping.mockResolvedValue('PONG');

    const result = await indicator.pingCheck('redis');

    expect(result).toEqual({ redis: { status: 'up' } });
  });

  it('reports down with the error message when the ping fails', async () => {
    redis.ping.mockRejectedValue(new Error('Connection is closed.'));

    const result = await indicator.pingCheck('redis');

    expect(result).toEqual({
      redis: { status: 'down', message: 'Connection is closed.' },
    });
  });

  it('reports down when the ping takes longer than the timeout', async () => {
    jest.useFakeTimers();
    redis.ping.mockReturnValue(new Promise(() => undefined));

    const resultPromise = indicator.pingCheck('redis');
    await jest.advanceTimersByTimeAsync(1500);
    const result = await resultPromise;

    expect(result).toEqual({
      redis: { status: 'down', message: 'Redis ping timed out after 1500ms' },
    });
  });

  it('closes the Redis connection on shutdown without waiting for Redis', () => {
    indicator.onModuleDestroy();

    expect(redis.disconnect).toHaveBeenCalledTimes(1);
    expect(redis.quit).not.toHaveBeenCalled();
  });
});
