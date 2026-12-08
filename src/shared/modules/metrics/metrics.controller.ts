import { Controller, Get, Inject, Res, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { Registry } from 'prom-client';

import { METRICS_PATH, METRICS_REGISTRY } from '@/shared/constants';
import { MetricsTokenGuard } from './metrics-token.guard';

// GET /metrics for Prometheus, in its text format. Outside the /api/{version}
// prefix (see main.ts) and hidden from Swagger: it is not part of the API.
@Controller(METRICS_PATH)
@ApiExcludeController()
@UseGuards(MetricsTokenGuard)
export class MetricsController {
  constructor(@Inject(METRICS_REGISTRY) private readonly registry: Registry) {}

  @Get()
  async metrics(@Res() res: Response) {
    const body = await this.registry.metrics();

    res.setHeader('Content-Type', this.registry.contentType);
    res.send(body);
  }
}
