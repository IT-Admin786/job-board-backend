import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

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
    const appliedStep = {
      jobApplicationActivityId: 'activity-1',
      activityType: JobApplicationActivityTypeEnum.APPLIED,
    } as JobApplicationActivityEntity;

    const mockQueryBuilder = () => {
      const queryBuilder = {
        select: jest.fn(),
        where: jest.fn(),
        andWhere: jest.fn(),
        orderBy: jest.fn(),
        addOrderBy: jest.fn(),
        setParameters: jest.fn(),
        getMany: jest.fn().mockResolvedValue([appliedStep]),
      };
      queryBuilder.select.mockReturnValue(queryBuilder);
      queryBuilder.where.mockReturnValue(queryBuilder);
      queryBuilder.andWhere.mockReturnValue(queryBuilder);
      queryBuilder.orderBy.mockReturnValue(queryBuilder);
      queryBuilder.addOrderBy.mockReturnValue(queryBuilder);
      queryBuilder.setParameters.mockReturnValue(queryBuilder);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(
          queryBuilder as unknown as SelectQueryBuilder<JobApplicationActivityEntity>,
        );

      return queryBuilder;
    };

    it('finds only applied, reviewed and status changes of the application', async () => {
      const queryBuilder = mockQueryBuilder();

      await expect(
        repository.findCandidateTimeline(JOB_APPLICATION_ID),
      ).resolves.toEqual([appliedStep]);

      expect(queryBuilder.select).toHaveBeenCalledWith([
        'activity.jobApplicationActivityId',
        'activity.activityType',
        'activity.status',
        'activity.createdAt',
      ]);
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'activity.jobApplicationId = :jobApplicationId',
        { jobApplicationId: JOB_APPLICATION_ID },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'activity.activityType IN (:...activityTypes)',
        {
          activityTypes: [
            JobApplicationActivityTypeEnum.APPLIED,
            JobApplicationActivityTypeEnum.REVIEWED,
            JobApplicationActivityTypeEnum.STATUS_CHANGED,
          ],
        },
      );
    });

    it('orders oldest first, then applied, reviewed, status change for activities saved together', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateTimeline(JOB_APPLICATION_ID);

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'activity.createdAt',
        'ASC',
      );
      expect(queryBuilder.addOrderBy.mock.calls).toEqual([
        [
          'CASE activity.activityType WHEN :appliedType THEN 0 WHEN :reviewedType THEN 1 ELSE 2 END',
          'ASC',
        ],
        ['activity.jobApplicationActivityId', 'ASC'],
      ]);
      expect(queryBuilder.setParameters).toHaveBeenCalledWith({
        appliedType: JobApplicationActivityTypeEnum.APPLIED,
        reviewedType: JobApplicationActivityTypeEnum.REVIEWED,
      });
    });
  });
});
