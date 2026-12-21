import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, NotFoundException } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import {
  JobApplicationQueueActionEnum,
  JobApplicationQueueJobs,
} from '@/job/job-application/types';
import { QueueNameEnum } from '@/shared/constants/queue';
import { redisConnection } from '@/shared/modules/queue/redis-connection';
import { TypedJob } from '@/shared/types';

// Runs the application queue's jobs. A thrown error makes BullMQ retry the
// job (see APPLICATION_QUEUE_DEFAULT_OPTIONS), except UnrecoverableError,
// which fails it right away: a contact or application deleted since the job
// was queued won't come back on a retry.
@Processor(QueueNameEnum.APPLICATION_QUEUE, { connection: redisConnection })
export class JobApplicationProcessor extends WorkerHost {
  private readonly logger = new Logger(JobApplicationProcessor.name);

  constructor(private readonly jobApplicationsService: JobApplicationsService) {
    super();
  }

  async process(job: TypedJob<JobApplicationQueueJobs>): Promise<void> {
    try {
      switch (job.name) {
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- the only job name for now; more cases will follow
        case JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN:
          await this.jobApplicationsService.syncGuestCandidateById(job.data);
          break;
        default:
          throw new UnrecoverableError(`Unknown job: ${String(job.name)}`);
      }
    } catch (error) {
      const attempt = job.attemptsMade + 1;
      const reason = error instanceof Error ? error.message : String(error);

      this.logger.error(
        `Application queue job ${job.name} (${job.id}) failed on attempt ${attempt}: ${reason}`,
        error instanceof Error ? error.stack : undefined,
      );

      if (error instanceof NotFoundException) {
        throw new UnrecoverableError(reason);
      }

      throw error;
    }
  }
}
