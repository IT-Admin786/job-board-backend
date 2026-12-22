import { Processor } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { Job } from 'bullmq';

import { NOTIFICATION_CHANNELS } from '@/shared/constants';
import { QueueNameEnum } from '@/shared/constants/queue';
import { BaseProcessor, redisConnection } from '@/shared/modules/queue';
import type { NotificationChannels, NotificationJobData } from '@/shared/types';

// Delivers one queued notification through its channel; BaseProcessor logs
// it. A thrown error makes BullMQ retry the job (see NOTIFICATION_JOB_OPTIONS),
// except UnrecoverableError, which fails it right away.
@Processor(QueueNameEnum.NOTIFICATION_QUEUE, { connection: redisConnection })
export class NotificationProcessor extends BaseProcessor<
  Job<NotificationJobData>
> {
  constructor(
    @Inject(NOTIFICATION_CHANNELS)
    private readonly channels: NotificationChannels,
  ) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    await this.channels[job.data.channel].send(job.data);
  }

  // The recipient and message stay out of the logs.
  protected describeJob(job: Job<NotificationJobData>): string {
    return `type=${job.data.type} channel=${job.data.channel}`;
  }
}
