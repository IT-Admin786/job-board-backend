import { createMock } from '@golevelup/ts-jest';
import type { Response } from 'express';
import { Counter, Registry } from 'prom-client';

import { MetricsController } from './metrics.controller';

describe('MetricsController', () => {
  it('sends the registry in Prometheus text format', async () => {
    const registry = new Registry();
    new Counter({
      name: 'test_requests_total',
      help: 'Test counter.',
      registers: [registry],
    }).inc(5);
    const controller = new MetricsController(registry);
    const res = createMock<Response>();

    await controller.metrics(res);

    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      registry.contentType,
    );
    expect(res.send).toHaveBeenCalledWith(
      expect.stringContaining('test_requests_total 5'),
    );
  });
});
