import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';

import { NOTIFICATION_CHANNELS } from '@/shared/constants';
import { QueueNameEnum } from '@/shared/constants/queue';
import { redisConnection } from '@/shared/modules/queue/redis-connection';
import type { NotificationChannels, NotificationJobData } from '@/shared/types';

// Delivers one queued notification through its channel. A thrown error makes
// BullMQ retry the job (see NOTIFICATION_JOB_OPTIONS), except
// UnrecoverableError, which fails it right away.
@Processor(QueueNameEnum.NOTIFICATION_QUEUE, { connection: redisConnection })
export class NotificationProcessor extends WorkerHost {
  constructor(
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: NotificationChannels,
    private readonly logger: PinoLogger,
  ) {
    super();
    this.logger.setContext(NotificationProcessor.name);
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    const { type, channel } = job.data;
    const attempt = job.attemptsMade + 1;

    try {
      await this.channels[channel].send(job.data);

      this.logger.info({
        event: 'notification_sent',
        jobId: job.id,
        type,
        channel,
        attempt,
      });
    } catch (error) {
      const maxAttempts = job.opts.attempts ?? 1;

      this.logger.error({
        event: 'notification_failed',
        jobId: job.id,
        type,
        channel,
        attempt,
        willRetry:
          !(error instanceof UnrecoverableError) && attempt < maxAttempts,
        reason: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }
}
