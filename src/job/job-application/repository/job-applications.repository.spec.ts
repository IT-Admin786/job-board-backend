import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  RecentApplicantSortByEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { JobApplicationRepository } from './job-applications.repository';

describe('JobApplicationRepository', () => {
  let repository: JobApplicationRepository;
  let ormRepository: Repository<JobApplicationEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationRepository,
        {
          provide: getRepositoryToken(JobApplicationEntity, 'postgres'),
          useValue: createMock<Repository<JobApplicationEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobApplicationRepository>(JobApplicationRepository);
    ormRepository = module.get(
      getRepositoryToken(JobApplicationEntity, 'postgres'),
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('findRecentApplicants', () => {
    const schoolId = '40d625c5-3af1-46ee-8ab9-4414825fb7c6';

    const assignedRow = {
      jobApplicationId: 'application-1',
      candidateName: 'Jane Marie Doe',
      jobId: 'job-1',
      jobTitle: 'Special Education Teacher',
      applicationDate: new Date('2026-10-02T09:00:00.000Z'),
      currentStage: JobApplicationStatusEnum.SHORTLISTED,
      assignedTeamMemberId: 'manager-1',
      assignedTeamMember: 'John Smith',
    };

    // Guest application with no name, for a job without a manager.
    const unassignedRow = {
      jobApplicationId: 'application-2',
      candidateName: null,
      jobId: 'job-2',
      jobTitle: 'Speech Therapist',
      applicationDate: new Date('2026-10-01T09:00:00.000Z'),
      currentStage: JobApplicationStatusEnum.APPLIED,
      assignedTeamMemberId: null,
      assignedTeamMember: null,
    };

    // Chainable query builder stub that records every call.
    const mockQueryBuilder = (
      rows: Record<string, unknown>[],
      total: number,
    ) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'innerJoin',
        'leftJoin',
        'where',
        'andWhere',
        'select',
        'addSelect',
        'groupBy',
        'orderBy',
        'addOrderBy',
        'offset',
        'limit',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getCount = jest.fn().mockResolvedValue(total);
      queryBuilder.getRawMany = jest.fn().mockResolvedValue(rows);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it('returns applicant rows with the total count', async () => {
      mockQueryBuilder([assignedRow, unassignedRow], 2);

      const [data, total] = await repository.findRecentApplicants(schoolId, {});

      expect(total).toBe(2);
      expect(data).toEqual([assignedRow, unassignedRow]);
    });

    it('scopes to the school and excludes draft applications', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'job.schoolId = :schoolId',
        { schoolId },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      );
    });

    it('selects candidate, job, stage and manager fields under response aliases', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {});

      expect(queryBuilder.select).toHaveBeenCalledWith(
        'jobApplication.jobApplicationId',
        'jobApplicationId',
      );
      const aliases = queryBuilder.addSelect.mock.calls.map(
        ([, alias]: [string, string]) => alias,
      );
      expect(aliases).toEqual([
        'candidateName',
        'jobId',
        'jobTitle',
        'applicationDate',
        'currentStage',
        'assignedTeamMemberId',
        'assignedTeamMember',
      ]);
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'jobApplication.appliedAt',
        'applicationDate',
      );
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'jobApplication.status',
        'currentStage',
      );
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        expect.stringContaining('jobApplication.firstName'),
        'candidateName',
      );
    });

    it('joins only many-to-one relations, so rows are not duplicated', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {});

      expect(queryBuilder.innerJoin).toHaveBeenCalledTimes(1);
      expect(queryBuilder.innerJoin).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      // The manager is optional, so it must not drop unassigned applications.
      expect(queryBuilder.leftJoin).toHaveBeenCalledTimes(1);
      expect(queryBuilder.leftJoin).toHaveBeenCalledWith(
        'job.manager',
        'manager',
      );
      expect(queryBuilder.groupBy).not.toHaveBeenCalled();
    });

    it('keeps applications without an assigned team member', async () => {
      mockQueryBuilder([unassignedRow], 1);

      const [data] = await repository.findRecentApplicants(schoolId, {});

      expect(data[0]).toMatchObject({
        assignedTeamMemberId: null,
        assignedTeamMember: null,
        candidateName: null,
      });
    });

    it('returns an empty page when there are no applicants', async () => {
      mockQueryBuilder([], 0);

      await expect(
        repository.findRecentApplicants(schoolId, {}),
      ).resolves.toEqual([[], 0]);
    });

    it('applies search, job and stage filters', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {
        search: 'jane',
        jobId: 'job-1',
        status: JobApplicationStatusEnum.HIRED,
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('ILIKE :search'),
        { search: '%jane%' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.jobId = :jobId',
        { jobId: 'job-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status = :status',
        { status: JobApplicationStatusEnum.HIRED },
      );
    });

    it('counts with the same filters before paginating', async () => {
      const queryBuilder = mockQueryBuilder([], 7);

      const [, total] = await repository.findRecentApplicants(schoolId, {
        status: JobApplicationStatusEnum.APPLIED,
      });

      expect(total).toBe(7);
      const countOrder = queryBuilder.getCount.mock.invocationCallOrder[0];
      const lastFilterOrder = Math.max(
        ...queryBuilder.andWhere.mock.invocationCallOrder,
      );
      expect(countOrder).toBeGreaterThan(lastFilterOrder);
      expect(countOrder).toBeLessThan(
        queryBuilder.offset.mock.invocationCallOrder[0],
      );
    });

    it.each([
      [1, 10, 0],
      [2, 10, 10],
      [3, 25, 50],
    ])(
      'page %i with limit %i starts at offset %i',
      async (page, limit, offset) => {
        const queryBuilder = mockQueryBuilder([], 0);

        await repository.findRecentApplicants(schoolId, { page, limit });

        expect(queryBuilder.offset).toHaveBeenCalledWith(offset);
        expect(queryBuilder.limit).toHaveBeenCalledWith(limit);
      },
    );

    it('defaults to the first page with the default limit', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {});

      expect(queryBuilder.offset).toHaveBeenCalledWith(0);
      expect(queryBuilder.limit).toHaveBeenCalledWith(10);
    });

    it('sorts by application date, newest first, by default', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {});

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'jobApplication.appliedAt',
        'DESC',
        'NULLS LAST',
      );
      // Unique tie-breaker for stable pages; no duplicate date ordering.
      expect(queryBuilder.addOrderBy).toHaveBeenCalledTimes(1);
      expect(queryBuilder.addOrderBy).toHaveBeenCalledWith(
        'jobApplication.jobApplicationId',
        'ASC',
      );
    });

    it('sorts by application date ascending', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {
        sortBy: RecentApplicantSortByEnum.APPLICATION_DATE,
        sortOrder: SortOrderEnum.ASC,
      });

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'jobApplication.appliedAt',
        'ASC',
        'NULLS LAST',
      );
    });

    it.each([
      [RecentApplicantSortByEnum.CANDIDATE_NAME, '"candidateName"'],
      [RecentApplicantSortByEnum.JOB_TITLE, 'job.title'],
      [RecentApplicantSortByEnum.CURRENT_STAGE, 'jobApplication.status'],
    ])('sorts by %s through the allowlisted %s', async (sortBy, column) => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findRecentApplicants(schoolId, {
        sortBy,
        sortOrder: SortOrderEnum.ASC,
      });

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        column,
        'ASC',
        'NULLS LAST',
      );
      expect(queryBuilder.addOrderBy).toHaveBeenNthCalledWith(
        1,
        'jobApplication.appliedAt',
        'DESC',
        'NULLS LAST',
      );
      expect(queryBuilder.addOrderBy).toHaveBeenNthCalledWith(
        2,
        'jobApplication.jobApplicationId',
        'ASC',
      );
    });
  });
});
