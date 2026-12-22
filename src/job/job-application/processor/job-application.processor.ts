import { Processor } from '@nestjs/bullmq';
import { NotFoundException } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { JobApplicationContactSyncService } from '@/job/job-application/service/job-application-contact-sync.service';
import {
  JobApplicationQueueActionEnum,
  JobApplicationQueueJobs,
} from '@/job/job-application/types';
import { QueueNameEnum } from '@/shared/constants/queue';
import { BaseProcessor, redisConnection } from '@/shared/modules/queue';
import { TypedJob } from '@/shared/types';

// Runs the application queue's jobs; BaseProcessor logs them. A thrown error
// makes BullMQ retry the job (see APPLICATION_QUEUE_DEFAULT_OPTIONS), except
// UnrecoverableError, which fails it right away: a contact or application
// deleted since the job was queued won't come back on a retry.
@Processor(QueueNameEnum.APPLICATION_QUEUE, { connection: redisConnection })
export class JobApplicationProcessor extends BaseProcessor {
  constructor(
    private readonly contactSyncService: JobApplicationContactSyncService,
  ) {
    super();
  }

  async process(job: TypedJob<JobApplicationQueueJobs>): Promise<void> {
    // Read before the switch narrows job to never in the default branch.
    const jobName: string = job.name;

    try {
      switch (job.name) {
        case JobApplicationQueueActionEnum.SYNC_CANDIDATE:
          await this.contactSyncService.syncCandidateById(job.data);
          break;
        case JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN:
          await this.contactSyncService.syncCandidateChildrenById(job.data);
          break;
        default:
          throw new UnrecoverableError(`Unknown job: ${jobName}`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new UnrecoverableError(error.message);
      }

      throw error;
    }
  }
}
