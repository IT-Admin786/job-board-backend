import { EventEmitter } from 'node:events';
import type { Request, Response } from 'express';
import { Registry } from 'prom-client';

import { HttpMetricsMiddleware } from './http-metrics.middleware';

// A response that emits 'close' like Node's ServerResponse does.
class FakeResponse extends EventEmitter {
  statusCode = 200;
  writableFinished = false;

  finish(statusCode: number) {
    this.statusCode = statusCode;
    this.writableFinished = true;
    this.emit('close');
  }

  abort() {
    this.emit('close');
  }
}

describe('HttpMetricsMiddleware', () => {
  let registry: Registry;
  let middleware: HttpMetricsMiddleware;
  let next: jest.Mock;

  beforeEach(() => {
    registry = new Registry();
    middleware = new HttpMetricsMiddleware(registry);
    next = jest.fn();
  });

  const requestCount = async (labels: string) => {
    const metrics = await registry.metrics();
    const line = metrics
      .split('\n')
      .find((metric) =>
        metric.startsWith(`http_request_duration_seconds_count{${labels}}`),
      );

    return line != null ? Number(line.split(' ').pop()) : 0;
  };

  const inFlight = async () => {
    const metric = await registry
      .getSingleMetric('http_requests_in_flight')
      ?.get();

    return metric?.values[0]?.value;
  };

  it('records a handled request under its route pattern, not its URL', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/jobs/7',
      baseUrl: '',
      route: { path: '/api/v1/jobs/:id' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.finish(200);

    expect(next).toHaveBeenCalledTimes(1);
    expect(
      await requestCount(
        'method="GET",route="/api/v1/jobs/:id",status_code="200"',
      ),
    ).toBe(1);
  });

  it('records requests no controller handled as unmatched', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/nothing-here',
      baseUrl: '',
      route: { path: '/api/v1/*path' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.finish(404);

    expect(
      await requestCount('method="GET",route="unmatched",status_code="404"'),
    ).toBe(1);
  });

  it('records requests without any route as unmatched', async () => {
    const req = {
      method: 'POST',
      originalUrl: '/wp-login.php',
      baseUrl: '',
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.finish(404);

    expect(
      await requestCount('method="POST",route="unmatched",status_code="404"'),
    ).toBe(1);
  });

  it('records 499 when the client disconnects before the response is sent', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/reports',
      baseUrl: '',
      route: { path: '/api/v1/reports' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.abort();

    expect(
      await requestCount(
        'method="GET",route="/api/v1/reports",status_code="499"',
      ),
    ).toBe(1);
  });

  it('counts a request as in flight until its response closes', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/jobs?page=2',
      baseUrl: '',
      route: { path: '/api/v1/jobs' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    expect(await inFlight()).toBe(1);

    res.finish(200);
    expect(await inFlight()).toBe(0);
  });

  it('leaves a notification stream out of the metrics', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/notifications/stream',
      baseUrl: '',
      route: { path: '/api/v1/notifications/stream' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    expect(await inFlight()).toBe(0);
    res.finish(200);

    expect(next).toHaveBeenCalledTimes(1);
    expect(
      await requestCount(
        'method="GET",route="/api/v1/notifications/stream",status_code="200"',
      ),
    ).toBe(0);
  });

  it('leaves the staff notification stream with a query string out of the metrics', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/admin/notifications/stream?retry=1',
      baseUrl: '',
      route: { path: '/api/v1/admin/notifications/stream' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.finish(200);

    expect(
      await requestCount(
        'method="GET",route="/api/v1/admin/notifications/stream",status_code="200"',
      ),
    ).toBe(0);
  });

  it('leaves a notification stream requested with a trailing slash and other casing out of the metrics', async () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/Notifications/Stream/',
      baseUrl: '',
      route: { path: '/api/v1/notifications/stream' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    res.finish(200);

    expect(
      await requestCount(
        'method="GET",route="/api/v1/notifications/stream",status_code="200"',
      ),
    ).toBe(0);
  });
});
