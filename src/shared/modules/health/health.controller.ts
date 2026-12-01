import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { HEALTH_CHECK_TIMEOUT_MS, HEALTH_PATH } from '@/shared/constants';
import { RedisHealthIndicator } from './indicators/redis.health-indicator';

@Controller(HEALTH_PATH)
@ApiTags('Health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly typeOrmHealthIndicator: TypeOrmHealthIndicator,
    private readonly redisHealthIndicator: RedisHealthIndicator,
    @InjectDataSource('postgres') private readonly dataSource: DataSource,
  ) {}

  // Answers as long as the process is up and the event loop is responsive.
  // Never checks dependencies: a database outage must not make the process
  // manager restart a healthy app.
  @Get('live')
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness check: the process is running' })
  live() {
    return this.health.check([]);
  }

  // Answers 503 when the app cannot serve requests because Postgres or Redis
  // is unreachable. Used by monitoring and alerting.
  @Get('ready')
  @HealthCheck()
  @ApiOperation({
    summary: 'Readiness check: Postgres and Redis are reachable',
  })
  ready() {
    return this.health.check([
      () =>
        this.typeOrmHealthIndicator.pingCheck('database', {
          connection: this.dataSource,
          timeout: HEALTH_CHECK_TIMEOUT_MS,
        }),
      () => this.redisHealthIndicator.pingCheck('redis'),
    ]);
  }
}
