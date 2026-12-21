import type { BulkJobOptions, Job } from 'bullmq';

// A queue's jobs are described by a job map: an interface from each job name
// to the type of its payload, e.g.
//   interface ApplicationQueueJobs { 'parse-resume': { attachmentId: string } }

// The job names of a job map.
export type QueueJobName<M extends object> = Extract<keyof M, string>;

// A job of any name in the map, carrying that name's payload. Switching on
// job.name narrows job.data to the payload of that name.
export type TypedJob<M extends object, R = void> = {
  [N in QueueJobName<M>]: Job<M[N], R, N>;
}[QueueJobName<M>];

// One addBulk entry: a job name with its own payload.
export type TypedBulkJob<M extends object> = {
  [N in QueueJobName<M>]: { name: N; data: M[N]; opts?: BulkJobOptions };
}[QueueJobName<M>];
