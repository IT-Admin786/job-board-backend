import { Processor, WorkerHost } from '@nestjs/bullmq';

import { PROFILE_IMAGE_CLEANUP_QUEUE } from '@/shared/constants';
import { redisConnection } from '@/shared/modules/queue/redis-connection';
import { ProfileImageCleanupsService } from './profile-image-cleanups.service';

// Runs due profile image cleanups, when triggered after an update and on a
// schedule (see ProfileImageCleanupsService). The work is in the database,
// so a lost job loses nothing: the next run picks it up.
@Processor(PROFILE_IMAGE_CLEANUP_QUEUE, {
  connection: redisConnection,
  concurrency: 1,
})
export class ProfileImageCleanupsProcessor extends WorkerHost {
  constructor(private readonly cleanups: ProfileImageCleanupsService) {
    super();
  }

  async process(): Promise<void> {
    // Batches until nothing is due.
    while ((await this.cleanups.processDue()) > 0) {
      // keep going
    }
  }
}
