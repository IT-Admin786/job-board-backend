import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { CreateJobApplicationDto } from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  ApplicantSortByEnum,
  ApplicationFile,
  RecentApplicantSortByEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { EMPLOYER_JOB_SCOPE, EmployerJobOwner } from '@/job/jobs/types';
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
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };

    const jobApplication = {
      jobApplicationId: 'application-1',
      jobId: 'job-1',
      firstName: 'Jane',
      middleName: null,
      lastName: 'Doe',
      appliedAt: new Date('2026-10-02T09:00:00.000Z'),
      status: JobApplicationStatusEnum.SHORTLISTED,
      job: {
        jobId: 'job-1',
        title: 'Special Education Teacher',
      },
    } as unknown as JobApplicationEntity;

    // Chainable query builder stub that records every call.
    const mockQueryBuilder = (
      entities: JobApplicationEntity[] = [],
      total = 0,
    ) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'addSelect',
        'innerJoin',
        'innerJoinAndSelect',
        'leftJoin',
        'where',
        'andWhere',
        'orderBy',
        'addOrderBy',
        'skip',
        'take',
        'offset',
        'limit',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getManyAndCount = jest
        .fn()
        .mockResolvedValue([entities, total]);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    const orderByCalls = (queryBuilder: Record<string, jest.Mock>): unknown[] =>
      queryBuilder.addOrderBy.mock.calls;

    it('returns entities with the total count from getManyAndCount', async () => {
      const queryBuilder = mockQueryBuilder([jobApplication], 7);

      await expect(repository.findRecentApplicants(owner, {})).resolves.toEqual(
        [[jobApplication], 7],
      );
      expect(queryBuilder.getManyAndCount).toHaveBeenCalledTimes(1);
    });

    it('returns an empty page when there are no applicants', async () => {
      mockQueryBuilder();

      await expect(repository.findRecentApplicants(owner, {})).resolves.toEqual(
        [[], 0],
      );
    });

    it("scopes to the employer's jobs and excludes draft applications", async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        EMPLOYER_JOB_SCOPE,
        owner,
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      );
    });

    it('loads the full application with its job, like other repositories', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledTimes(1);
      expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      expect(queryBuilder.select).not.toHaveBeenCalled();
      expect(queryBuilder.addSelect).not.toHaveBeenCalled();
      expect(queryBuilder.innerJoin).not.toHaveBeenCalled();
      expect(queryBuilder.leftJoin).not.toHaveBeenCalled();
    });

    it('applies search, job and stage filters', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {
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

    it('adds no optional filters when none are requested', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      // Only the draft exclusion.
      expect(queryBuilder.andWhere).toHaveBeenCalledTimes(1);
    });

    it.each([
      [1, 10, 0],
      [2, 10, 10],
      [3, 25, 50],
    ])(
      'paginates page %i with limit %i through paginate() (skip %i)',
      async (page, limit, skip) => {
        const queryBuilder = mockQueryBuilder();

        await repository.findRecentApplicants(owner, { page, limit });

        expect(queryBuilder.skip).toHaveBeenCalledWith(skip);
        expect(queryBuilder.take).toHaveBeenCalledWith(limit);
        expect(queryBuilder.offset).not.toHaveBeenCalled();
        expect(queryBuilder.limit).not.toHaveBeenCalled();
      },
    );

    it('defaults to the first page with the default limit', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      expect(queryBuilder.skip).toHaveBeenCalledWith(0);
      expect(queryBuilder.take).toHaveBeenCalledWith(10);
    });

    it.each([
      [{ page: 0, limit: 0 }, 0, 10],
      [{ page: -1, limit: 101 }, 0, 100],
    ])('clamps out-of-range pagination %o', async (query, skip, take) => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, query);

      expect(queryBuilder.skip).toHaveBeenCalledWith(skip);
      expect(queryBuilder.take).toHaveBeenCalledWith(take);
    });

    it('caps the limit at the maximum page size', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, { limit: 500 });

      expect(queryBuilder.take).toHaveBeenCalledWith(100);
    });

    it('sorts by application date, newest first, by default', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      expect(orderByCalls(queryBuilder)).toEqual([
        ['jobApplication.appliedAt', 'DESC', 'NULLS LAST'],
        ['jobApplication.jobApplicationId', 'ASC'],
      ]);
    });

    it.each([
      [
        RecentApplicantSortByEnum.APPLICATION_DATE,
        ['jobApplication.appliedAt'],
      ],
      [
        RecentApplicantSortByEnum.CANDIDATE_NAME,
        [
          'jobApplication.firstName',
          'jobApplication.middleName',
          'jobApplication.lastName',
        ],
      ],
      [RecentApplicantSortByEnum.JOB_TITLE, ['job.title']],
      [RecentApplicantSortByEnum.CURRENT_STAGE, ['jobApplication.status']],
    ])('sorts by %s on %j', async (sortBy, columns) => {
      for (const sortOrder of Object.values(SortOrderEnum)) {
        const queryBuilder = mockQueryBuilder();

        await repository.findRecentApplicants(owner, { sortBy, sortOrder });

        // Requested direction applies to every sort column, nulls always
        // last, then the unique id breaks ties between equal values.
        expect(orderByCalls(queryBuilder)).toEqual([
          ...columns.map((column) => [column, sortOrder, 'NULLS LAST']),
          ['jobApplication.jobApplicationId', 'ASC'],
        ]);
      }
    });

    it('sets the order before paginating', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findRecentApplicants(owner, {});

      expect(
        Math.max(...queryBuilder.addOrderBy.mock.invocationCallOrder),
      ).toBeLessThan(queryBuilder.skip.mock.invocationCallOrder[0]);
      expect(queryBuilder.orderBy).not.toHaveBeenCalled();
    });
  });

  describe('findApplicants', () => {
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };

    const mockQueryBuilder = (
      entities: JobApplicationEntity[] = [],
      total = 0,
    ) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'addSelect',
        'innerJoinAndSelect',
        'leftJoinAndSelect',
        'where',
        'andWhere',
        'addOrderBy',
        'skip',
        'take',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getManyAndCount = jest
        .fn()
        .mockResolvedValue([entities, total]);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    const andWhereSql = (queryBuilder: Record<string, jest.Mock>) =>
      queryBuilder.andWhere.mock.calls.map(([condition]: unknown[]) =>
        typeof condition === 'string' ? condition : 'brackets',
      );

    it('returns an empty page when there are no applicants', async () => {
      mockQueryBuilder();

      await expect(repository.findApplicants(owner, {})).resolves.toEqual([
        [],
        0,
      ]);
    });

    it("scopes to the employer's jobs and excludes drafts", async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        EMPLOYER_JOB_SCOPE,
        owner,
      );
      expect(andWhereSql(queryBuilder)).toEqual([
        'jobApplication.status != :draftStatus',
      ]);
    });

    it('loads the job with each applicant', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {});

      expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      expect(queryBuilder.leftJoinAndSelect).not.toHaveBeenCalled();
    });

    it('applies job, stage, location, search and date filters', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {
        jobId: 'job-1',
        stage: JobApplicationStatusEnum.SHORTLISTED,
        search: 'jane',
        location: 'austin',
        dateFrom: '2026-10-01',
        dateTo: '2026-10-31',
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.jobId = :jobId',
        { jobId: 'job-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status = :stage',
        { stage: JobApplicationStatusEnum.SHORTLISTED },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.appliedAt >= CAST(:dateFrom AS date)',
        { dateFrom: '2026-10-01' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.appliedAt < CAST(:dateTo AS date) + 1',
        { dateTo: '2026-10-31' },
      );
      // search and location are each one bracketed OR group.
      expect(
        andWhereSql(queryBuilder).filter((sql) => sql === 'brackets'),
      ).toHaveLength(2);
    });

    it('defaults to newest applications first on the first page', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {});

      expect(queryBuilder.addOrderBy.mock.calls).toEqual([
        ['jobApplication.appliedAt', 'DESC', 'NULLS LAST'],
        ['jobApplication.jobApplicationId', 'ASC'],
      ]);
      expect(queryBuilder.skip).toHaveBeenCalledWith(0);
      expect(queryBuilder.take).toHaveBeenCalledWith(10);
    });

    it.each([
      [ApplicantSortByEnum.APPLICATION_DATE, ['jobApplication.appliedAt']],
      [
        ApplicantSortByEnum.CANDIDATE_NAME,
        [
          'jobApplication.firstName',
          'jobApplication.middleName',
          'jobApplication.lastName',
        ],
      ],
      [ApplicantSortByEnum.EXPERIENCE, ['jobApplication.yearsOfExperience']],
      [ApplicantSortByEnum.CURRENT_STAGE, ['jobApplication.status']],
    ])('sorts by %s on %j', async (sortBy, columns) => {
      for (const sortOrder of Object.values(SortOrderEnum)) {
        const queryBuilder = mockQueryBuilder();

        await repository.findApplicants(owner, { sortBy, sortOrder });

        expect(queryBuilder.addOrderBy.mock.calls).toEqual([
          ...columns.map((column) => [column, sortOrder, 'NULLS LAST']),
          ['jobApplication.jobApplicationId', 'ASC'],
        ]);
      }
    });
  });

  describe('findCandidateApplications', () => {
    const CONTACT_ID = 'c3d4e5f6-0000-4000-8000-000000000001';

    const mockQueryBuilder = () => {
      const queryBuilder = {
        addSelect: jest.fn(),
        innerJoinAndSelect: jest.fn(),
        leftJoinAndSelect: jest.fn(),
        where: jest.fn(),
        andWhere: jest.fn(),
        orderBy: jest.fn(),
        addOrderBy: jest.fn(),
        skip: jest.fn(),
        take: jest.fn(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      queryBuilder.addSelect.mockReturnValue(queryBuilder);
      queryBuilder.innerJoinAndSelect.mockReturnValue(queryBuilder);
      queryBuilder.leftJoinAndSelect.mockReturnValue(queryBuilder);
      queryBuilder.where.mockReturnValue(queryBuilder);
      queryBuilder.andWhere.mockReturnValue(queryBuilder);
      queryBuilder.orderBy.mockReturnValue(queryBuilder);
      queryBuilder.addOrderBy.mockReturnValue(queryBuilder);
      queryBuilder.skip.mockReturnValue(queryBuilder);
      queryBuilder.take.mockReturnValue(queryBuilder);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it("scopes to the candidate's own applications and excludes drafts", async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateApplications(CONTACT_ID, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'jobApplication.contactId = :contactId',
        { contactId: CONTACT_ID },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledTimes(1);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      );
    });

    it('loads the job with its school and address', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateApplications(CONTACT_ID, {});

      expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'job.school',
        'school',
      );
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'job.address',
        'address',
      );
    });

    it('loads updatedAt for the last updated date', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateApplications(CONTACT_ID, {});

      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'jobApplication.updatedAt',
      );
    });

    it('filters by status', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateApplications(CONTACT_ID, {
        status: JobApplicationStatusEnum.HIRED,
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status = :status',
        { status: JobApplicationStatusEnum.HIRED },
      );
    });

    it('orders newest applied first with a stable tie-breaker', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findCandidateApplications(CONTACT_ID, {});

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'jobApplication.appliedAt',
        'DESC',
        'NULLS LAST',
      );
      expect(queryBuilder.addOrderBy).toHaveBeenCalledWith(
        'jobApplication.jobApplicationId',
        'ASC',
      );
    });
  });

  describe('findApplicantDetails', () => {
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };
    const jobApplicationId = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

    const mockQueryBuilder = (entity: JobApplicationEntity | null = null) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'addSelect',
        'innerJoin',
        'leftJoin',
        'innerJoinAndSelect',
        'leftJoinAndSelect',
        'where',
        'andWhere',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getOne = jest.fn().mockResolvedValue(entity);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it('returns null when no application matches', async () => {
      mockQueryBuilder();

      await expect(
        repository.findApplicantDetails(owner, jobApplicationId),
      ).resolves.toBeNull();
    });

    it("scopes to the id, the employer's jobs and excludes drafts", async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicantDetails(owner, jobApplicationId);

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'jobApplication.jobApplicationId = :jobApplicationId',
        { jobApplicationId },
      );
      expect(queryBuilder.andWhere.mock.calls).toEqual([
        [EMPLOYER_JOB_SCOPE, owner],
        [
          'jobApplication.status != :draftStatus',
          { draftStatus: JobApplicationStatusEnum.DRAFT },
        ],
      ]);
    });

    it('joins the job, contact, reviewer and attachments in one query', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicantDetails(owner, jobApplicationId);

      expect(queryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      expect(queryBuilder.leftJoinAndSelect.mock.calls).toEqual([
        ['jobApplication.contact', 'contact'],
        ['jobApplication.reviewer', 'reviewer'],
        ['jobApplication.resume', 'resume'],
        ['jobApplication.coverLetter', 'coverLetter'],
      ]);
    });

    it('does not select sensitive applicant columns', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicantDetails(owner, jobApplicationId);

      const selected = [
        ...(queryBuilder.select.mock.calls as [string[]][]),
        ...(queryBuilder.addSelect.mock.calls as [string[]][]),
      ].flatMap(([columns]: [string[]]) => columns);
      for (const column of [
        'jobApplication.socialSecurityNumber',
        'jobApplication.dob',
        'jobApplication.ethincity',
        'jobApplication.eSignature',
        'jobApplication.gender',
      ]) {
        expect(selected).not.toContain(column);
      }
    });
  });

  describe('transactional writes', () => {
    const jobApplicationId = '6f1d2c3b-4a5e-4f60-8a71-9b0c1d2e3f40';
    let manager: jest.Mocked<EntityManager>;

    beforeEach(() => {
      manager = createMock<EntityManager>();
      const transaction = jest.fn(
        (work: (transactionManager: EntityManager) => Promise<unknown>) =>
          work(manager),
      );
      Object.defineProperty(ormRepository, 'manager', {
        value: { transaction },
      });
    });

    it('submits the application and records the applied activity in one transaction', async () => {
      const submission = {
        status: JobApplicationStatusEnum.APPLIED,
        appliedAt: new Date('2026-12-01T00:00:00.000Z'),
      };
      const activity = {
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.APPLIED,
        description: 'Application received',
        status: JobApplicationStatusEnum.APPLIED,
        performedBy: null,
      };

      await repository.submit(jobApplicationId, submission, activity);

      expect(manager.update).toHaveBeenCalledWith(
        JobApplicationEntity,
        { jobApplicationId },
        submission,
      );
      expect(manager.insert).toHaveBeenCalledWith(
        JobApplicationActivityEntity,
        activity,
      );
    });

    it('updates the status and records its activities in one transaction', async () => {
      const update = {
        status: JobApplicationStatusEnum.HIRED,
        remark: null,
        reviewedAt: new Date('2026-12-01T00:00:00.000Z'),
      };
      const statusChanged = {
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.STATUS_CHANGED,
        description: 'Moved to Hired',
        status: JobApplicationStatusEnum.HIRED,
        performedBy: null,
      };

      await repository.updateStatus(jobApplicationId, update, [statusChanged]);

      expect(manager.update).toHaveBeenCalledWith(
        JobApplicationEntity,
        { jobApplicationId },
        update,
      );
      expect(manager.insert).toHaveBeenCalledWith(
        JobApplicationActivityEntity,
        [statusChanged],
      );
    });

    it('inserts no activity when the status update adds none', async () => {
      const update = {
        status: JobApplicationStatusEnum.HIRED,
        remark: 'Strong references',
        reviewedAt: new Date('2026-12-01T00:00:00.000Z'),
      };

      await repository.updateStatus(jobApplicationId, update, []);

      expect(manager.update).toHaveBeenCalledWith(
        JobApplicationEntity,
        { jobApplicationId },
        update,
      );
      expect(manager.insert).not.toHaveBeenCalled();
    });
  });

  describe('createPublic', () => {
    const jobApplicationId = '6f1d2c3b-4a5e-4f60-8a71-9b0c1d2e3f40';
    const createDto = {
      jobId: '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f',
      email: 'candidate@example.com',
    } as CreateJobApplicationDto;
    const resume = { originalname: 'resume.pdf' } as ApplicationFile;

    it('deletes the draft and rethrows when attaching the files fails', async () => {
      const jobApplication = {
        jobApplicationId,
        status: JobApplicationStatusEnum.DRAFT,
      } as JobApplicationEntity;
      jest.spyOn(ormRepository, 'create').mockReturnValue(jobApplication);
      jest.spyOn(ormRepository, 'save').mockResolvedValue(jobApplication);
      const remove = jest.spyOn(ormRepository, 'delete');
      const failure = new Error('upload failed');
      const attachFiles = jest.fn().mockRejectedValue(failure);

      await expect(
        repository.createPublic(createDto, attachFiles, resume),
      ).rejects.toBe(failure);
      expect(remove).toHaveBeenCalledWith({
        jobApplicationId,
        status: JobApplicationStatusEnum.DRAFT,
      });
    });

    it('keeps the application when the files are attached', async () => {
      const jobApplication = {
        jobApplicationId,
        status: JobApplicationStatusEnum.DRAFT,
      } as JobApplicationEntity;
      jest.spyOn(ormRepository, 'create').mockReturnValue(jobApplication);
      jest.spyOn(ormRepository, 'save').mockResolvedValue(jobApplication);
      const remove = jest.spyOn(ormRepository, 'delete');
      const attachFiles = jest.fn().mockResolvedValue(undefined);

      await expect(
        repository.createPublic(createDto, attachFiles, resume),
      ).resolves.toBe(jobApplication);
      expect(attachFiles).toHaveBeenCalledWith(
        jobApplication,
        resume,
        undefined,
      );
      expect(remove).not.toHaveBeenCalled();
    });
  });

  describe('deleteDraft', () => {
    it('deletes the application only while it is a draft', async () => {
      const remove = jest.spyOn(ormRepository, 'delete');

      await repository.deleteDraft('6f1d2c3b-4a5e-4f60-8a71-9b0c1d2e3f40');

      expect(remove).toHaveBeenCalledWith({
        jobApplicationId: '6f1d2c3b-4a5e-4f60-8a71-9b0c1d2e3f40',
        status: JobApplicationStatusEnum.DRAFT,
      });
    });
  });
});
