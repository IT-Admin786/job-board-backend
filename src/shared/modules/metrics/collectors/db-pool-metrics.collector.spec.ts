import { Registry } from 'prom-client';
import { DataSource } from 'typeorm';

import { DbPoolMetricsCollector } from './db-pool-metrics.collector';

describe('DbPoolMetricsCollector', () => {
  let registry: Registry;

  beforeEach(() => {
    registry = new Registry();
  });

  it('reports pool connections and the pool size on scrape', async () => {
    const dataSource = {
      driver: {
        master: {
          totalCount: 7,
          idleCount: 2,
          waitingCount: 4,
          options: { max: 10 },
        },
      },
    } as unknown as DataSource;
    new DbPoolMetricsCollector(dataSource, registry);

    const metrics = await registry.metrics();

    expect(metrics).toContain('db_pool_connections{state="total"} 7');
    expect(metrics).toContain('db_pool_connections{state="idle"} 2');
    expect(metrics).toContain('db_pool_connections{state="waiting"} 4');
    expect(metrics).toContain('db_pool_connections{state="max"} 10');
  });

  it('reports nothing before the DataSource is initialized', async () => {
    const dataSource = { driver: {} } as unknown as DataSource;
    new DbPoolMetricsCollector(dataSource, registry);

    const metrics = await registry.metrics();

    expect(metrics).not.toContain('db_pool_connections{');
  });
});
