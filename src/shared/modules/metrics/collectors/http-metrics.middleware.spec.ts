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
    const req = { method: 'POST', baseUrl: '' } as unknown as Request;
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
      baseUrl: '',
      route: { path: '/api/v1/jobs' },
    } as unknown as Request;
    const res = new FakeResponse();

    middleware.use(req, res as unknown as Response, next);
    expect(await inFlight()).toBe(1);

    res.finish(200);
    expect(await inFlight()).toBe(0);
  });
});
