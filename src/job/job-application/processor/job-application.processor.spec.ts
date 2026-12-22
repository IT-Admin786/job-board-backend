import { createMock } from '@golevelup/ts-jest';
import { NotFoundException } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { JobApplicationContactSyncService } from '@/job/job-application/service/job-application-contact-sync.service';
import {
  JobApplicationQueueActionEnum,
  JobApplicationQueueJobs,
} from '@/job/job-application/types';
import { TypedJob } from '@/shared/types';
import { JobApplicationProcessor } from './job-application.processor';

const DATA = { contactId: 'contact-1', jobApplicationId: 'application-1' };

const syncJob = (
  name: JobApplicationQueueActionEnum = JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
) =>
  ({
    id: 'job-1',
    name,
    data: DATA,
    attemptsMade: 0,
  }) as unknown as TypedJob<JobApplicationQueueJobs>;

describe('JobApplicationProcessor', () => {
  const contactSyncService = createMock<JobApplicationContactSyncService>();
  const processor = new JobApplicationProcessor(contactSyncService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('syncs the contact for a sync-candidate-children job', async () => {
    await processor.process(syncJob());

    expect(contactSyncService.syncGuestCandidateById).toHaveBeenCalledWith(
      DATA,
    );
  });

  it('syncs the logged-in candidate for a sync-candidate job', async () => {
    await processor.process(
      syncJob(JobApplicationQueueActionEnum.SYNC_CANDIDATE),
    );

    expect(contactSyncService.syncCandidateById).toHaveBeenCalledWith(DATA);
    expect(contactSyncService.syncGuestCandidateById).not.toHaveBeenCalled();
  });

  it('rethrows a failure so the job is retried', async () => {
    contactSyncService.syncGuestCandidateById.mockRejectedValue(
      new Error('db down'),
    );

    const result = processor.process(syncJob());

    await expect(result).rejects.toThrow('db down');
    await expect(result).rejects.not.toBeInstanceOf(UnrecoverableError);
  });

  it('fails the job without retries when the contact or application is gone', async () => {
    contactSyncService.syncGuestCandidateById.mockRejectedValue(
      new NotFoundException('Contact not found'),
    );

    await expect(processor.process(syncJob())).rejects.toBeInstanceOf(
      UnrecoverableError,
    );
  });
});
