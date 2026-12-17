import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { Gauge, Histogram, Registry } from 'prom-client';

import {
  HTTP_DURATION_BUCKETS,
  METRICS_EXCLUDED_PATH_SUFFIXES,
  METRICS_MIDDLEWARE_ROUTE,
  METRICS_REGISTRY,
  METRICS_UNMATCHED_ROUTE,
} from '@/shared/constants';

// Status recorded when the client disconnects before the response is sent
// (nginx's convention).
const CLIENT_CLOSED_REQUEST = 499;

// Records request rate, errors and latency for every request, including ones
// rejected by guards or pipes and 404s, which an interceptor would miss.
@Injectable()
export class HttpMetricsMiddleware implements NestMiddleware {
  private readonly duration: Histogram<'method' | 'route' | 'status_code'>;
  private readonly inFlight: Gauge;

  constructor(@Inject(METRICS_REGISTRY) registry: Registry) {
    this.duration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds, by route pattern.',
      labelNames: ['method', 'route', 'status_code'],
      buckets: HTTP_DURATION_BUCKETS,
      registers: [registry],
    });

    this.inFlight = new Gauge({
      name: 'http_requests_in_flight',
      help: 'HTTP requests currently being handled.',
      registers: [registry],
    });
  }

  use(req: Request, res: Response, next: NextFunction) {
    if (this.isExcluded(req)) {
      next();
      return;
    }

    const start = process.hrtime.bigint();
    this.inFlight.inc();

    res.once('close', () => {
      this.inFlight.dec();

      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      const statusCode = res.writableFinished
        ? res.statusCode
        : CLIENT_CLOSED_REQUEST;

      this.duration.observe(
        {
          method: req.method,
          route: this.routeOf(req),
          status_code: String(statusCode),
        },
        seconds,
      );
    });

    next();
  }

  // Long-lived streams, see METRICS_EXCLUDED_PATH_SUFFIXES. Express matches
  // routes ignoring case and a trailing slash, so the path is compared the
  // same way.
  private isExcluded(req: Request): boolean {
    const path = req.originalUrl
      .split('?')[0]
      .replace(/\/+$/, '')
      .toLowerCase();

    return METRICS_EXCLUDED_PATH_SUFFIXES.some((suffix) =>
      path.endsWith(suffix),
    );
  }

  // The route pattern (/api/v1/jobs/:id), never the raw URL: one label value
  // per route keeps the number of time series bounded.
  private routeOf(req: Request): string {
    const routePath: unknown = (req.route as { path?: unknown } | undefined)
      ?.path;

    if (
      typeof routePath !== 'string' ||
      routePath.endsWith(METRICS_MIDDLEWARE_ROUTE)
    ) {
      return METRICS_UNMATCHED_ROUTE;
    }

    return `${req.baseUrl}${routePath}`;
  }
}
