import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobEntity } from '@/job/jobs/entity';
import { EMPLOYER_JOB_SCOPE, JobPerformanceSortByEnum } from '@/job/jobs/types';
import { JobStatusEnum } from '@/job/types';
import { JobRepository } from './jobs.repository';

describe('JobRepository Integration Test', () => {
  let repository: JobRepository;
  let ormRepository: Repository<JobEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobRepository,
        {
          provide: getRepositoryToken(JobEntity, 'postgres'),
          useValue: createMock<Repository<JobEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobRepository>(JobRepository);
    ormRepository = module.get(getRepositoryToken(JobEntity, 'postgres'));
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('job detail lookups', () => {
    const mockDetailQueryBuilder = () => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'where',
        'andWhere',
        'setFindOptions',
        'addSelect',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getRawAndEntities = jest.fn().mockResolvedValue({
        entities: [{ jobId: 'job-1' }],
        raw: [{ applicantsCount: '4' }],
      });
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it('finds only published jobs by slug', async () => {
      const queryBuilder = mockDetailQueryBuilder();

      await expect(repository.findBySlug('teacher')).resolves.toEqual({
        jobId: 'job-1',
        applicantsCount: 4,
      });
      expect(queryBuilder.where).toHaveBeenCalledWith('job.slug = :slug', {
        slug: 'teacher',
      });
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'job.status = :openStatus',
        { openStatus: JobStatusEnum.OPEN },
      );
    });

    it('finds a job by id whatever its status', async () => {
      const queryBuilder = mockDetailQueryBuilder();

      await repository.findDetailById('job-1');

      expect(queryBuilder.where).toHaveBeenCalledWith('job.jobId = :jobId', {
        jobId: 'job-1',
      });
      expect(queryBuilder.andWhere).not.toHaveBeenCalledWith(
        'job.status = :openStatus',
        expect.anything(),
      );
    });
  });

  describe('last activity', () => {
    it('sets it when a job is created', async () => {
      const saveSpy = jest
        .spyOn(ormRepository, 'save')
        .mockResolvedValue({ jobId: 'job-1' } as JobEntity);
      const createSpy = jest
        .spyOn(ormRepository, 'create')
        .mockImplementation((data) => data as JobEntity);

      await repository.create({ title: 'Teacher' } as never);

      const [created] = createSpy.mock.calls[0] as [Partial<JobEntity>];
      expect(created.title).toBe('Teacher');
      expect(created.lastActivityAt).toBeInstanceOf(Date);
      expect(saveSpy).toHaveBeenCalled();
    });

    it('sets it when a job is updated', async () => {
      const job = { jobId: 'job-1' } as JobEntity;
      const mergeSpy = jest.spyOn(ormRepository, 'merge');
      jest.spyOn(ormRepository, 'save').mockResolvedValue(job);
      jest.spyOn(ormRepository, 'findOne').mockResolvedValue(job);

      await repository.update(job, { title: 'Teacher' });

      const [mergedJob, dto, activity] = mergeSpy.mock.calls[0] as [
        JobEntity,
        Partial<JobEntity>,
        Partial<JobEntity>,
      ];
      expect(mergedJob).toBe(job);
      expect(dto).toEqual({ title: 'Teacher' });
      expect(activity.lastActivityAt).toBeInstanceOf(Date);
    });

    it('sets it to the deletion time when a job is deleted', async () => {
      const job = { jobId: 'job-1' } as JobEntity;
      const saveSpy = jest.spyOn(ormRepository, 'save').mockResolvedValue(job);

      await repository.delete(job);

      expect(saveSpy).toHaveBeenCalledWith(
        expect.objectContaining({ lastActivityAt: job.deletedAt }),
      );
      expect(job.lastActivityAt).toBeInstanceOf(Date);
    });

    it('sets it on opening a job without bumping updated_at', async () => {
      const updateSpy = jest.spyOn(ormRepository, 'update');

      await repository.touchLastActivity('job-1');

      const [criteria, values] = updateSpy.mock.calls[0] as [
        unknown,
        { lastActivityAt: () => string; updatedAt: () => string },
      ];
      expect(criteria).toEqual({ jobId: 'job-1' });
      expect(values.lastActivityAt()).toBe('CURRENT_TIMESTAMP');
      expect(values.updatedAt()).toBe('"updated_at"');
    });
  });

  describe('findEmployerJobPerformance', () => {
    const schoolId = '40d625c5-3af1-46ee-8ab9-4414825fb7c6';
    const owner = { schoolId, managerId: 'contact-1' };

    // Chainable query builder stub that records every call.
    const mockQueryBuilder = (
      rows: Record<string, unknown>[],
      total: number,
    ) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'where',
        'andWhere',
        'select',
        'addSelect',
        'leftJoin',
        'groupBy',
        'addGroupBy',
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

    it('scopes jobs to the employer and converts applicant counts', async () => {
      const queryBuilder = mockQueryBuilder(
        [
          {
            jobId: 'job-1',
            title: 'Teacher',
            status: JobStatusEnum.OPEN,
            postedOn: '2026-01-01',
            expiresAt: null,
            totalApplicants: '3',
          },
        ],
        1,
      );

      const [data, total] = await repository.findEmployerJobPerformance(
        owner,
        {},
      );

      expect(queryBuilder.where).toHaveBeenCalledWith(
        EMPLOYER_JOB_SCOPE,
        owner,
      );
      expect(total).toBe(1);
      expect(data).toEqual([
        expect.objectContaining({ jobId: 'job-1', totalApplicants: 3 }),
      ]);
    });

    it('counts non-draft applicants through a grouped left join', async () => {
      const queryBuilder = mockQueryBuilder(
        [
          { jobId: 'job-1', totalApplicants: '2' },
          { jobId: 'job-2', totalApplicants: '0' },
        ],
        2,
      );

      const [data] = await repository.findEmployerJobPerformance(owner, {});

      expect(queryBuilder.leftJoin).toHaveBeenCalledWith(
        'job.applications',
        'jobApplication',
        'jobApplication.status != :draftStatus',
        { draftStatus: 'draft' },
      );
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'COUNT(jobApplication.jobApplicationId)',
        'totalApplicants',
      );
      expect(queryBuilder.groupBy).toHaveBeenCalledWith('job.jobId');
      // Jobs without applicants are kept with a count of 0.
      expect(data.map((job) => job.totalApplicants)).toEqual([2, 0]);
    });

    it("returns each job's school verification, or null without a school", async () => {
      const verifiedAt = new Date('2026-01-01');
      const queryBuilder = mockQueryBuilder(
        [
          {
            jobId: 'job-1',
            totalApplicants: '0',
            schoolId: 'school-1',
            schoolVerifiedAt: verifiedAt,
          },
          {
            jobId: 'job-2',
            totalApplicants: '0',
            schoolId: 'school-2',
            schoolVerifiedAt: null,
          },
          {
            jobId: 'job-3',
            totalApplicants: '0',
            schoolId: null,
            schoolVerifiedAt: null,
          },
        ],
        3,
      );

      const [data] = await repository.findEmployerJobPerformance(owner, {});

      expect(queryBuilder.leftJoin).toHaveBeenCalledWith(
        'job.school',
        'school',
      );
      expect(queryBuilder.addGroupBy).toHaveBeenCalledWith('school.schoolId');
      expect(data.map((job) => job.school)).toEqual([
        { verifiedAt },
        { verifiedAt: null },
        null,
      ]);
      expect(data[0]).not.toHaveProperty('schoolId');
      expect(data[0]).not.toHaveProperty('schoolVerifiedAt');
    });

    it('defaults to the first page with the default limit', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findEmployerJobPerformance(owner, {});

      expect(queryBuilder.offset).toHaveBeenCalledWith(0);
      expect(queryBuilder.limit).toHaveBeenCalledWith(10);
    });

    it('returns an empty page when the school has no jobs', async () => {
      mockQueryBuilder([], 0);

      await expect(
        repository.findEmployerJobPerformance(owner, {}),
      ).resolves.toEqual([[], 0]);
    });

    it('applies search, status and pagination', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findEmployerJobPerformance(owner, {
        search: 'teach',
        status: JobStatusEnum.PAUSED,
        page: 3,
        limit: 5,
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'job.title ILIKE :title',
        { title: '%teach%' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'job.status = :status',
        { status: JobStatusEnum.PAUSED },
      );
      expect(queryBuilder.offset).toHaveBeenCalledWith(10);
      expect(queryBuilder.limit).toHaveBeenCalledWith(5);
    });

    it('returns the last activity and the latest application date', async () => {
      const lastActivityAt = new Date('2026-01-10T09:00:00Z');
      const lastAppliedAt = new Date('2026-01-12T15:00:00Z');
      const queryBuilder = mockQueryBuilder(
        [
          {
            jobId: 'job-1',
            totalApplicants: '1',
            lastActivityAt,
            lastAppliedAt,
          },
        ],
        1,
      );

      const [data] = await repository.findEmployerJobPerformance(owner, {});

      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'job.lastActivityAt',
        'lastActivityAt',
      );
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'MAX(jobApplication.appliedAt)',
        'lastAppliedAt',
      );
      expect(data[0]).toEqual(
        expect.objectContaining({ lastActivityAt, lastAppliedAt }),
      );
    });

    it('sorts by last activity when requested', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findEmployerJobPerformance(owner, {
        sortBy: JobPerformanceSortByEnum.LAST_ACTIVITY,
      });

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        'job.lastActivityAt',
        'DESC',
        'NULLS LAST',
      );
    });

    it('sorts by the latest application when requested', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findEmployerJobPerformance(owner, {
        sortBy: JobPerformanceSortByEnum.LAST_APPLIED,
      });

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        '"lastAppliedAt"',
        'DESC',
        'NULLS LAST',
      );
    });

    it('sorts by applicant count when requested', async () => {
      const queryBuilder = mockQueryBuilder([], 0);

      await repository.findEmployerJobPerformance(owner, {
        sortBy: JobPerformanceSortByEnum.MOST_APPLICANTS,
      });

      expect(queryBuilder.orderBy).toHaveBeenCalledWith(
        '"totalApplicants"',
        'DESC',
      );
      expect(queryBuilder.addOrderBy).toHaveBeenCalledWith(
        'job.createdAt',
        'DESC',
      );
    });
  });
});
