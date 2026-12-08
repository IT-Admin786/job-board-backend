import { EventEmitter } from 'node:events';
import { createMock } from '@golevelup/ts-jest';
import { WorkerHost } from '@nestjs/bullmq';
import { DiscoveryService } from '@nestjs/core';
import type { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import { Job, Queue, Worker } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { Registry } from 'prom-client';

import { QUEUE_METRICS_READ_TIMEOUT_MS } from '@/shared/constants';
import { QueueMetricsCollector } from './queue-metrics.collector';

// A WorkerHost whose worker is a plain event emitter, so tests can emit the
// 'completed'/'failed' events BullMQ workers emit.
class FakeWorkerHost extends WorkerHost {
  readonly fakeWorker = Object.assign(new EventEmitter(), {
    name: 'notifications',
  });

  override get worker(): Worker {
    return this.fakeWorker as unknown as Worker;
  }

  process(): Promise<void> {
    return Promise.resolve();
  }
}

describe('QueueMetricsCollector', () => {
  let registry: Registry;
  let collector: QueueMetricsCollector;
  let queue: Queue;
  let workerHost: FakeWorkerHost;

  beforeEach(() => {
    registry = new Registry();

    // Passes `instanceof Queue` without connecting to Redis.
    queue = Object.assign(Object.create(Queue.prototype) as Queue, {
      name: 'notifications',
      // An empty answer by default; tests that need counts set their own.
      getJobCounts: jest.fn().mockResolvedValue({}),
    });
    workerHost = new FakeWorkerHost();

    const discovery = createMock<DiscoveryService>();
    discovery.getProviders.mockReturnValue([
      { instance: queue } as InstanceWrapper,
      { instance: workerHost } as InstanceWrapper,
      { instance: { unrelated: true } } as InstanceWrapper,
    ]);

    collector = new QueueMetricsCollector(
      discovery,
      registry,
      createMock<PinoLogger>(),
    );
    collector.onApplicationBootstrap();
  });

  it('reports the count of every BullMQ state per queue on scrape', async () => {
    jest.mocked(queue.getJobCounts).mockResolvedValue({
      waiting: 3,
      active: 1,
      delayed: 0,
      prioritized: 0,
      'waiting-children': 0,
      completed: 40,
      failed: 2,
    });

    const metrics = await registry.metrics();

    // No states passed: BullMQ returns all of its own.
    expect(queue.getJobCounts).toHaveBeenCalledWith();
    expect(metrics).toContain(
      'bullmq_queue_jobs{queue="notifications",state="waiting-children"} 0',
    );
    expect(metrics).toContain(
      'bullmq_queue_jobs{queue="notifications",state="waiting"} 3',
    );
    expect(metrics).toContain(
      'bullmq_queue_jobs{queue="notifications",state="active"} 1',
    );
    expect(metrics).toContain(
      'bullmq_queue_jobs{queue="notifications",state="failed"} 2',
    );
  });

  it('leaves out a queue it cannot read instead of failing the scrape', async () => {
    jest
      .mocked(queue.getJobCounts)
      .mockRejectedValue(new Error('Connection is closed.'));

    const metrics = await registry.metrics();

    expect(metrics).not.toContain('bullmq_queue_jobs{');
  });

  it('shares one Redis read between overlapping scrapes, and both see every queue', async () => {
    let answerRedis!: (counts: Record<string, number>) => void;
    jest.mocked(queue.getJobCounts).mockReturnValue(
      new Promise((resolve) => {
        answerRedis = resolve;
      }),
    );

    const firstScrape = registry.metrics();
    const secondScrape = registry.metrics();
    answerRedis({
      waiting: 3,
      active: 1,
      delayed: 0,
      prioritized: 0,
      'waiting-children': 0,
      completed: 40,
      failed: 2,
    });
    const [first, second] = await Promise.all([firstScrape, secondScrape]);

    expect(queue.getJobCounts).toHaveBeenCalledTimes(1);
    expect(first).toContain(
      'bullmq_queue_jobs{queue="notifications",state="waiting"} 3',
    );
    expect(second).toContain(
      'bullmq_queue_jobs{queue="notifications",state="waiting"} 3',
    );
  });

  it('records the processing time of completed jobs', async () => {
    const job = { processedOn: 1_000, finishedOn: 1_300 } as Job;

    workerHost.fakeWorker.emit('completed', job);

    const metrics = await registry.metrics();
    expect(metrics).toContain(
      'bullmq_job_duration_seconds_sum{queue="notifications",result="completed"} 0.3',
    );
    expect(metrics).toContain(
      'bullmq_job_duration_seconds_count{queue="notifications",result="completed"} 1',
    );
  });

  it('records the processing time of failed attempts', async () => {
    const job = { processedOn: 1_000, finishedOn: 3_000 } as Job;

    workerHost.fakeWorker.emit('failed', job);

    const metrics = await registry.metrics();
    expect(metrics).toContain(
      'bullmq_job_duration_seconds_count{queue="notifications",result="failed"} 1',
    );
  });

  it('records failed attempts that will be retried, which have no finishedOn', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1_500);
    const job = { processedOn: 1_000, finishedOn: undefined } as Job;

    workerHost.fakeWorker.emit('failed', job);
    jest.mocked(Date.now).mockRestore();

    const metrics = await registry.metrics();
    expect(metrics).toContain(
      'bullmq_job_duration_seconds_sum{queue="notifications",result="failed"} 0.5',
    );
    expect(metrics).toContain(
      'bullmq_job_duration_seconds_count{queue="notifications",result="failed"} 1',
    );
  });

  it('ignores jobs that never started processing', async () => {
    const job = { processedOn: undefined, finishedOn: 2_000 } as Job;

    workerHost.fakeWorker.emit('failed', job);

    const metrics = await registry.metrics();
    expect(metrics).not.toContain('bullmq_job_duration_seconds_count{');
  });

  it('leaves out a queue whose Redis stops answering instead of hanging the scrape', async () => {
    jest.useFakeTimers();
    jest.mocked(queue.getJobCounts).mockReturnValue(new Promise(() => {}));

    const scrape = registry.metrics();
    await jest.advanceTimersByTimeAsync(QUEUE_METRICS_READ_TIMEOUT_MS);
    const metrics = await scrape;
    jest.useRealTimers();

    expect(metrics).not.toContain('bullmq_queue_jobs{');
  });

  it('ignores failures that happened outside a job', async () => {
    workerHost.fakeWorker.emit('failed', undefined);

    const metrics = await registry.metrics();
    expect(metrics).not.toContain('bullmq_job_duration_seconds_count{');
  });
});
