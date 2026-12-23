import { OnWorkerEvent, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';

// Logs a queue's job lifecycle from the worker's events, so a processor only
// has to run its jobs. A processor extends it instead of WorkerHost; the
// handlers below are found on the parent class too (Nest scans the whole
// prototype chain for @OnWorkerEvent). TJob is the processor's job type, for
// describeJob.
export abstract class BaseProcessor<TJob extends Job = Job> extends WorkerHost {
  protected readonly logger = new Logger(this.constructor.name);

  // Extra detail for the job's log lines, e.g. a notification's type and
  // channel. Never the payload itself: it can hold personal data.
  protected describeJob(_job: TJob): string {
    return '';
  }

  @OnWorkerEvent('active')
  onActive(job: TJob) {
    this.logger.debug(
      `${this.formatJob(job)} started, attempt ${job.attemptsMade + 1}`,
    );
  }

  @OnWorkerEvent('completed')
  onCompleted(job: TJob) {
    const duration =
      job.finishedOn !== undefined && job.processedOn !== undefined
        ? ` in ${job.finishedOn - job.processedOn}ms`
        : '';

    this.logger.log(`${this.formatJob(job)} completed${duration}`);
  }

  // attemptsMade already counts the failed attempt. An UnrecoverableError
  // isn't retried, whatever attempts are left.
  @OnWorkerEvent('failed')
  onFailed(job: TJob | undefined, error: Error) {
    if (job === undefined) {
      this.logger.error(`A job failed: ${error.message}`, error.stack);
      return;
    }

    const maxAttempts = job.opts.attempts ?? 1;
    const willRetry =
      !(error instanceof UnrecoverableError) && job.attemptsMade < maxAttempts;

    this.logger.error(
      `${this.formatJob(job)} failed on attempt ${job.attemptsMade} of ${maxAttempts}${willRetry ? ', will retry' : ''}: ${error.message}`,
      error.stack,
    );
  }

  // The worker lost the job's lock, e.g. it was busy for too long; BullMQ
  // moves the job back to waiting, or fails it after too many stalls.
  @OnWorkerEvent('stalled')
  onStalled(jobId: string) {
    this.logger.warn(`Job ${jobId} stalled`);
  }

  // Errors of the worker itself, e.g. a lost Redis connection, not of a job.
  @OnWorkerEvent('error')
  onError(error: Error) {
    this.logger.error(`Worker error: ${error.message}`, error.stack);
  }

  private formatJob(job: TJob) {
    const detail = this.describeJob(job);

    return `Job ${job.name} (${job.id})${detail !== '' ? ` [${detail}]` : ''}`;
  }
}
