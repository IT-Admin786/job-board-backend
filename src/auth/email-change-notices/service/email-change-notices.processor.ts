import { Processor, WorkerHost } from '@nestjs/bullmq';

import { EMAIL_CHANGE_NOTICE_QUEUE } from '@/shared/constants';
import { redisConnection } from '@/shared/modules/queue/redis-connection';
import { EmailChangeNoticesService } from './email-change-notices.service';

// Sends the notices left pending, on a schedule (see
// EmailChangeNoticesService).
@Processor(EMAIL_CHANGE_NOTICE_QUEUE, {
  connection: redisConnection,
  concurrency: 1,
})
export class EmailChangeNoticesProcessor extends WorkerHost {
  constructor(private readonly notices: EmailChangeNoticesService) {
    super();
  }

  async process(): Promise<void> {
    await this.notices.sendPending();
  }
}
