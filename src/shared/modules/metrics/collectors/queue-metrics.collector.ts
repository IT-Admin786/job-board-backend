import { WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { Job, Queue, Worker } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { Gauge, Histogram, Registry } from 'prom-client';

import {
  METRICS_REGISTRY,
  QUEUE_JOB_DURATION_BUCKETS,
} from '@/shared/constants';
import { QueueJobResultEnum, QueueJobStateEnum } from '@/shared/types';

const JOB_STATES = Object.values(QueueJobStateEnum);

// BullMQ metrics for every registered queue and worker, found through Nest's
// DiscoveryService, so new queues are covered without changes here:
// - bullmq_queue_jobs: jobs per queue and state, read from Redis on scrape.
// - bullmq_job_duration_seconds: processing time of each finished attempt.
@Injectable()
export class QueueMetricsCollector implements OnApplicationBootstrap {
  private queues: Queue[] = [];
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
      this.recordJob(worker.name, job, QueueJobResultEnum.COMPLETED),
    );

    // job is undefined when the failure happened outside a job (e.g. a lock
    // could not be renewed); there is no duration to record then.
    worker.on('failed', (job: Job | undefined) => {
      if (job) {
        this.recordJob(worker.name, job, QueueJobResultEnum.FAILED);
      }
    });
  }

  private recordJob(queue: string, job: Job, result: QueueJobResultEnum) {
    if (job.processedOn === undefined || job.finishedOn === undefined) {
      return;
    }

    this.jobDuration.observe(
      { queue, result },
      (job.finishedOn - job.processedOn) / 1000,
    );
  }

  private async collectJobCounts() {
    // Drops states of queues that could not be read this time, instead of
    // reporting stale numbers.
    this.jobs.reset();

    await Promise.all(
      this.queues.map(async (queue) => {
        try {
          const counts = await queue.getJobCounts(...JOB_STATES);

          JOB_STATES.forEach((state) =>
            this.jobs.set({ queue: queue.name, state }, counts[state] ?? 0),
          );
        } catch (error: unknown) {
          // Redis is down. The readiness check and Redis alerts report that.
          this.logger.debug(
            { err: error, queue: queue.name },
            'Could not read queue job counts',
          );
        }
      }),
    );
  }
}
