import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, mixin, Type } from '@nestjs/common';
import { Job, JobsOptions, Queue } from 'bullmq';

import { QueueJobName, TypedBulkJob, TypedJob } from '@/shared/types';

// add/addBulk of a BullMQ queue, typed by its job map M (see TypedJob): a job
// is only accepted with a known name and that name's payload.
export class TypedQueueClient<M extends object, R = void> {
  constructor(protected readonly queue: Queue) {}

  add<N extends QueueJobName<M>>(name: N, data: M[N], opts?: JobsOptions) {
    return this.queue.add(name, data, opts) as Promise<Job<M[N], R, N>>;
  }

  addBulk(jobs: TypedBulkJob<M>[]) {
    return this.queue.addBulk(jobs) as Promise<TypedJob<M, R>[]>;
  }
}

// Builds the injectable client of one queue, so its name and job map are
// given together, in one place:
//   @Injectable()
//   export class ApplicationQueue extends createTypedQueue<ApplicationQueueJobs>(
//     QueueNameEnum.APPLICATION_QUEUE,
//   ) {}
// mixin() gives each built class its own name, so Nest keeps them apart.
export function createTypedQueue<M extends object, R = void>(
  queueName: string,
): Type<TypedQueueClient<M, R>> {
  @Injectable()
  class TypedQueueMixin extends TypedQueueClient<M, R> {
    constructor(@InjectQueue(queueName) queue: Queue) {
      super(queue);
    }
  }

  return mixin(TypedQueueMixin);
}
