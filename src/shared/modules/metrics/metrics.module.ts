import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { collectDefaultMetrics, Registry } from 'prom-client';

import { env } from '@/env';
import {
  METRICS_MIDDLEWARE_ROUTE,
  METRICS_PATH,
  METRICS_REGISTRY,
  METRICS_TOKEN,
} from '@/shared/constants';
import { DbPoolMetricsCollector } from './collectors/db-pool-metrics.collector';
import { HttpMetricsMiddleware } from './collectors/http-metrics.middleware';
import { QueueMetricsCollector } from './collectors/queue-metrics.collector';
import { MetricsTokenGuard } from './metrics-token.guard';
import { MetricsController } from './metrics.controller';

// Prometheus metrics for the app: Node.js runtime (CPU, memory, GC, event
// loop lag), HTTP requests, BullMQ queues and the Postgres pool. Served at
// GET /metrics on the API port, protected by METRICS_TOKEN.
@Module({
  imports: [DiscoveryModule],
  controllers: [MetricsController],
  providers: [
    {
      // A registry of our own instead of prom-client's global one, so tests
      // that build the module more than once never register a metric twice.
      provide: METRICS_REGISTRY,
      useFactory: () => {
        const registry = new Registry();
        collectDefaultMetrics({ register: registry });

        return registry;
      },
    },
    { provide: METRICS_TOKEN, useValue: env.METRICS_TOKEN },
    MetricsTokenGuard,
    QueueMetricsCollector,
    DbPoolMetricsCollector,
  ],
})
export class MetricsModule implements NestModule {
  // Prometheus scraping /metrics is not API traffic, so it is not counted.
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(HttpMetricsMiddleware)
      .exclude({ path: METRICS_PATH, method: RequestMethod.GET })
      .forRoutes({ path: METRICS_MIDDLEWARE_ROUTE, method: RequestMethod.ALL });
  }
}
