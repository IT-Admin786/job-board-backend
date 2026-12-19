import { Injectable } from '@nestjs/common';

import { JobApplicationQueueJobs } from '@/job/job-application/types';
import { QueueNameEnum } from '@/shared/constants/queue';
import { createTypedQueue } from '@/shared/modules/queue/typed-queue';

// Adds jobs to the application queue, typed by JobApplicationQueueJobs.
@Injectable()
export class JobApplicationQueue extends createTypedQueue<JobApplicationQueueJobs>(
  QueueNameEnum.APPLICATION_QUEUE,
) {}
