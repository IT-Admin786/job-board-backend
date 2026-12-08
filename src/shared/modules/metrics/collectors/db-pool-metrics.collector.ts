import { Inject, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Pool } from 'pg';
import { Gauge, Registry } from 'prom-client';
import { DataSource } from 'typeorm';
import type { PostgresDriver } from 'typeorm/driver/postgres/PostgresDriver';

import { METRICS_REGISTRY } from '@/shared/constants';
import { DbPoolConnectionStateEnum } from '@/shared/types';

// Postgres connection pool usage, read on scrape. A full pool with queries
// waiting shows up here before it shows up as slow endpoints.
@Injectable()
export class DbPoolMetricsCollector {
  private readonly connections: Gauge<'state'>;

  constructor(
    @InjectDataSource('postgres') private readonly dataSource: DataSource,
    @Inject(METRICS_REGISTRY) registry: Registry,
  ) {
    this.connections = new Gauge({
      name: 'db_pool_connections',
      help: 'Postgres pool connections: open (total), idle, queries waiting for one, and the pool size (max).',
      labelNames: ['state'],
      registers: [registry],
      collect: () => this.collect(),
    });
  }

  private collect() {
    const pool = this.pool();

    // Before the DataSource is initialized nothing is reported, rather than
    // a misleading pool size of 0.
    if (!pool) {
      return;
    }

    this.connections.set(
      { state: DbPoolConnectionStateEnum.TOTAL },
      pool.totalCount,
    );
    this.connections.set(
      { state: DbPoolConnectionStateEnum.IDLE },
      pool.idleCount,
    );
    this.connections.set(
      { state: DbPoolConnectionStateEnum.WAITING },
      pool.waitingCount,
    );

    if (pool.options.max !== undefined) {
      this.connections.set(
        { state: DbPoolConnectionStateEnum.MAX },
        pool.options.max,
      );
    }
  }

  // The pg Pool behind TypeORM; undefined until the DataSource is initialized.
  private pool(): Pool | undefined {
    const driver = this.dataSource.driver as PostgresDriver;

    return driver.master as Pool | undefined;
  }
}
