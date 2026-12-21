import { createMock } from '@golevelup/ts-jest';
import { NotFoundException } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import {
  JobApplicationQueueActionEnum,
  JobApplicationQueueJobs,
} from '@/job/job-application/types';
import { TypedJob } from '@/shared/types';
import { JobApplicationProcessor } from './job-application.processor';

const DATA = { contactId: 'contact-1', jobApplicationId: 'application-1' };

const syncJob = () =>
  ({
    id: 'job-1',
    name: JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
    data: DATA,
    attemptsMade: 0,
  }) as unknown as TypedJob<JobApplicationQueueJobs>;

describe('JobApplicationProcessor', () => {
  const jobApplicationsService = createMock<JobApplicationsService>();
  const processor = new JobApplicationProcessor(jobApplicationsService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('syncs the contact for a sync-candidate-children job', async () => {
    await processor.process(syncJob());

    expect(jobApplicationsService.syncGuestCandidateById).toHaveBeenCalledWith(
      DATA,
    );
  });

  it('rethrows a failure so the job is retried', async () => {
    jobApplicationsService.syncGuestCandidateById.mockRejectedValue(
      new Error('db down'),
    );

    const result = processor.process(syncJob());

    await expect(result).rejects.toThrow('db down');
    await expect(result).rejects.not.toBeInstanceOf(UnrecoverableError);
  });

  it('fails the job without retries when the contact or application is gone', async () => {
    jobApplicationsService.syncGuestCandidateById.mockRejectedValue(
      new NotFoundException('Contact not found'),
    );

    await expect(processor.process(syncJob())).rejects.toBeInstanceOf(
      UnrecoverableError,
    );
  });
});
