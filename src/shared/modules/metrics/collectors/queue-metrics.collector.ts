import { WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { Job, Queue, Worker } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { Gauge, Histogram, Registry } from 'prom-client';

import {
  METRICS_REGISTRY,
  QUEUE_JOB_DURATION_BUCKETS,
  QUEUE_METRICS_READ_TIMEOUT_MS,
} from '@/shared/constants';
import { QueueJobResultEnum, QueueJobStateEnum } from '@/shared/types';
import { withTimeout } from '@/shared/utils';

const JOB_STATES = Object.values(QueueJobStateEnum);

// BullMQ metrics for every registered queue and worker, found through Nest's
// DiscoveryService, so new queues are covered without changes here:
// - bullmq_queue_jobs: jobs per queue and state, read from Redis on scrape.
// - bullmq_job_duration_seconds: processing time of each finished attempt.
@Injectable()
export class QueueMetricsCollector implements OnApplicationBootstrap {
  private queues: Queue[] = [];
  private inFlightCollection: Promise<void> | undefined;
  private readonly jobs: Gauge<'queue' | 'state'>;
  private readonly jobDuration: Histogram<'queue' | 'result'>;

  constructor(
    private readonly discovery: DiscoveryService,
    @Inject(METRICS_REGISTRY) registry: Registry,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(QueueMetricsCollector.name);

    this.jobs = new Gauge({
      name: 'bullmq_queue_jobs',
      help: 'BullMQ jobs per queue and state.',
      labelNames: ['queue', 'state'],
      registers: [registry],
      collect: () => this.collectJobCounts(),
    });

    this.jobDuration = new Histogram({
      name: 'bullmq_job_duration_seconds',
      help: 'BullMQ job processing time in seconds, per attempt.',
      labelNames: ['queue', 'result'],
      buckets: QUEUE_JOB_DURATION_BUCKETS,
      registers: [registry],
    });
  }

  // Workers are created in onModuleInit, so they exist by now.
  onApplicationBootstrap() {
    const instances: unknown[] = this.discovery
      .getProviders()
      .map((wrapper): unknown => wrapper.instance);

    this.queues = instances.filter(
      (instance): instance is Queue => instance instanceof Queue,
    );

    instances
      .filter(
        (instance): instance is WorkerHost => instance instanceof WorkerHost,
      )
      .forEach((host) => this.observeWorker(host.worker));
  }

  private observeWorker(worker: Worker) {
    worker.on('completed', (job: Job) =>
      this.recordJob(
        worker.name,
        job,
        QueueJobResultEnum.COMPLETED,
        Date.now(),
      ),
    );

    // job is undefined when the failure happened outside a job (e.g. a lock
    // could not be renewed); there is no duration to record then.
    worker.on('failed', (job: Job | undefined) => {
      if (job) {
        this.recordJob(worker.name, job, QueueJobResultEnum.FAILED, Date.now());
      }
    });
  }

  // BullMQ sets finishedOn only when a job is done for good. A failed attempt
  // that will be retried has none, so the time the event arrived (attemptEnd)
  // stands in for it.
  private recordJob(
    queue: string,
    job: Job,
    result: QueueJobResultEnum,
    attemptEnd: number,
  ) {
    if (job.processedOn === undefined) {
      return;
    }

    const finishedOn = job.finishedOn ?? attemptEnd;

    this.jobDuration.observe(
      { queue, result },
      (finishedOn - job.processedOn) / 1000,
    );
  }

  // Scrapes that arrive while a collection is running (a second Prometheus,
  // a manual curl) share it instead of starting another round of Redis reads.
  private collectJobCounts(): Promise<void> {
    this.inFlightCollection ??= this.readAndApplyJobCounts().finally(() => {
      this.inFlightCollection = undefined;
    });

    return this.inFlightCollection;
  }

  // All queues are read first and the gauge is replaced in one synchronous
  // step, so a scrape never exposes a half-cleared or half-filled gauge.
  private async readAndApplyJobCounts() {
    const results = await Promise.all(
      this.queues.map((queue) => this.readJobCounts(queue)),
    );

    // Queues that could not be read this time are left out instead of
    // reporting stale numbers.
    this.jobs.reset();
    results.forEach((result) => {
      if (!result) {
        return;
      }

      JOB_STATES.forEach((state) =>
        this.jobs.set(
          { queue: result.queue, state },
          result.counts[state] ?? 0,
        ),
      );
    });
  }

  private async readJobCounts(queue: Queue) {
    try {
      // Bounded: prom-client waits for every collector before answering, so
      // a Redis that stops replying would otherwise hang the scrape.
      const counts = await withTimeout(
        queue.getJobCounts(...JOB_STATES),
        QUEUE_METRICS_READ_TIMEOUT_MS,
        `Reading job counts timed out after ${QUEUE_METRICS_READ_TIMEOUT_MS}ms`,
      );

      return { queue: queue.name, counts };
    } catch (error: unknown) {
      // Redis is down or too slow. The readiness check and Redis alerts
      // report that.
      this.logger.debug(
        { err: error, queue: queue.name },
        'Could not read queue job counts',
      );

      return undefined;
    }
  }
}
