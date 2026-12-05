import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { JobApplicationActivityRepository } from './job-application-activities.repository';

const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

describe('JobApplicationActivityRepository', () => {
  let repository: JobApplicationActivityRepository;
  let ormRepository: Repository<JobApplicationActivityEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationActivityRepository,
        {
          provide: getRepositoryToken(JobApplicationActivityEntity, 'postgres'),
          useValue: createMock<Repository<JobApplicationActivityEntity>>(),
        },
      ],
    }).compile();

    repository = module.get(JobApplicationActivityRepository);
    ormRepository = module.get(
      getRepositoryToken(JobApplicationActivityEntity, 'postgres'),
    );
  });

  describe('findCandidateTimeline', () => {
    it('finds only applied, reviewed and status changes, oldest first', async () => {
      const find = jest.spyOn(ormRepository, 'find').mockResolvedValue([]);

      await repository.findCandidateTimeline(JOB_APPLICATION_ID);

      expect(find).toHaveBeenCalledWith({
        select: {
          jobApplicationActivityId: true,
          activityType: true,
          status: true,
          createdAt: true,
        },
        where: {
          jobApplicationId: JOB_APPLICATION_ID,
          activityType: In([
            JobApplicationActivityTypeEnum.APPLIED,
            JobApplicationActivityTypeEnum.REVIEWED,
            JobApplicationActivityTypeEnum.STATUS_CHANGED,
          ]),
        },
        order: { createdAt: 'ASC', jobApplicationActivityId: 'ASC' },
      });
    });
  });
});
