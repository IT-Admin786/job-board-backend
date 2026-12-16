import { join } from 'node:path';
import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  Brackets,
  DataSource,
  EntityManager,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  ApplicantNavigationRow,
  ApplicantSortByEnum,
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

  describe('findApplicantLocations', () => {
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };

    const mockQueryBuilder = (rows: { location: string }[] = []) => {
      const queryBuilder: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'innerJoin',
        'where',
        'andWhere',
        'groupBy',
        'orderBy',
      ]) {
        queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
      }
      queryBuilder.getRawMany = jest.fn().mockResolvedValue(rows);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(queryBuilder as never);
      return queryBuilder;
    };

    it('returns the distinct locations as strings', async () => {
      mockQueryBuilder([{ location: 'Austin' }, { location: 'London' }]);

      await expect(
        repository.findApplicantLocations(owner, { jobId: 'job-1' }),
      ).resolves.toEqual(['Austin', 'London']);
    });

    it("scopes to the employer's job and excludes drafts", async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicantLocations(owner, { jobId: 'job-1' });

      expect(queryBuilder.where).toHaveBeenCalledWith(
        EMPLOYER_JOB_SCOPE,
        owner,
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.jobId = :jobId',
        { jobId: 'job-1' },
      );
    });

    it('drops empty locations and de-duplicates ignoring case in SQL', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicantLocations(owner, { jobId: 'job-1' });

      const [[selectSql]] = queryBuilder.select.mock.calls as [string][];
      expect(selectSql).toMatch(/^MIN\(COALESCE\(NULLIF\(REGEXP_REPLACE/);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        expect.stringMatching(/IS NOT NULL$/),
      );
      expect(queryBuilder.groupBy).toHaveBeenCalledWith(
        expect.stringMatching(/^LOWER\(/),
      );
    });
  });

  describe('countApplicantFilterOptions', () => {
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };

    // One recording builder per facet query, in call order.
    const mockQueryBuilders = () => {
      const builders: Record<string, jest.Mock>[] = [];
      jest.spyOn(ormRepository, 'createQueryBuilder').mockImplementation(() => {
        const queryBuilder: Record<string, jest.Mock> = {};
        for (const method of [
          'select',
          'addSelect',
          'innerJoin',
          'where',
          'andWhere',
          'groupBy',
          'addGroupBy',
          'orderBy',
          'setParameters',
        ]) {
          queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
        }
        const index = builders.length;
        queryBuilder.getQuery = jest.fn().mockReturnValue(`SELECT ${index}`);
        queryBuilder.getParameters = jest
          .fn()
          .mockReturnValue({ query: index });
        queryBuilder.getRawMany = jest
          .fn()
          .mockResolvedValue([
            { value: `facet-${builders.length}`, count: '1' },
          ]);
        builders.push(queryBuilder);
        return queryBuilder as never;
      });
      return builders;
    };

    const filters = {
      jobId: 'job-1',
      stage: JobApplicationStatusEnum.HIRED,
      isAuthorizedToWork: true,
      willingToRelocate: false,
      location: 'Austin',
    };
    // Each filter's condition and bound value in createApplicantsQuery.
    const conditions: [keyof typeof filters, string, unknown][] = [
      ['jobId', 'jobApplication.jobId = :jobId', { jobId: 'job-1' }],
      [
        'stage',
        'jobApplication.status = :stage',
        { stage: JobApplicationStatusEnum.HIRED },
      ],
      [
        'isAuthorizedToWork',
        'jobApplication.isAuthorizedToWork = :isAuthorizedToWork',
        { isAuthorizedToWork: true },
      ],
      [
        'willingToRelocate',
        'jobApplication.willingToRelocate = :willingToRelocate',
        { willingToRelocate: false },
      ],
    ];
    const hasLocationFilter = (queryBuilder: Record<string, jest.Mock>) =>
      queryBuilder.andWhere.mock.calls.some(
        ([condition]: unknown[]) => condition instanceof Brackets,
      );

    // Builders in call order: stage, isAuthorizedToWork, willingToRelocate,
    // then the location options subquery and the location count.
    it.each([
      ['stage', 0],
      ['isAuthorizedToWork', 1],
      ['willingToRelocate', 2],
      ['location', 3],
      ['location', 4],
    ] as const)(
      'counts %s (query %i) with every filter except its own',
      async (facet, index) => {
        const queryBuilder = mockQueryBuilders();

        await repository.countApplicantFilterOptions(owner, filters);

        const builder = queryBuilder[index];
        for (const [filter, sql, parameters] of conditions) {
          if (filter === facet) {
            expect(builder.andWhere).not.toHaveBeenCalledWith(
              sql,
              expect.anything(),
            );
          } else {
            expect(builder.andWhere).toHaveBeenCalledWith(sql, parameters);
          }
        }
        expect(hasLocationFilter(builder)).toBe(facet !== 'location');
      },
    );

    it('returns the rows of each facet query', async () => {
      mockQueryBuilders();

      await expect(
        repository.countApplicantFilterOptions(owner, filters),
      ).resolves.toEqual({
        stage: [{ value: 'facet-0', count: '1' }],
        isAuthorizedToWork: [{ value: 'facet-1', count: '1' }],
        willingToRelocate: [{ value: 'facet-2', count: '1' }],
        location: [{ value: 'facet-4', count: '1' }],
      });
    });

    it('groups stage, yes/no and location options by value', async () => {
      const builders = mockQueryBuilders();

      await repository.countApplicantFilterOptions(owner, {});

      expect(builders[0].groupBy).toHaveBeenCalledWith('jobApplication.status');
      expect(builders[0].addSelect).toHaveBeenCalledWith('COUNT(*)', 'count');
      // Options are findApplicantLocations' labels, de-duplicated ignoring case.
      expect(builders[3].select).toHaveBeenCalledWith(
        expect.stringMatching(/^MIN\(COALESCE\(/),
        'optionLabel',
      );
      expect(builders[3].groupBy).toHaveBeenCalledWith(
        expect.stringMatching(/^LOWER\(COALESCE\(/),
      );
    });

    it("counts a location with the list's city, state or country match, once per applicant", async () => {
      const builders = mockQueryBuilders();

      await repository.countApplicantFilterOptions(owner, {});

      // Buffalo, New York counts for both Buffalo and New York: the option
      // matches any of the three columns, as the list filter does.
      const [subQuery, alias, on] = builders[4].innerJoin.mock.calls.find(
        ([target]: unknown[]) => target === '(SELECT 3)',
      ) as [string, string, string];
      expect(subQuery).toBe('(SELECT 3)');
      expect(builders[4].setParameters).toHaveBeenCalledWith({ query: 3 });
      expect(alias).toBe('locationOption');
      ['city', 'state', 'country'].forEach((column) =>
        expect(on).toContain(`LOWER(REGEXP_REPLACE(jobApplication.${column},`),
      );
      expect(on).toMatch(/^"locationOption"\."optionKey" IN \(/);
      expect(builders[4].addSelect).toHaveBeenCalledWith(
        'COUNT(DISTINCT jobApplication.jobApplicationId)',
        'count',
      );
      expect(builders[4].groupBy).toHaveBeenCalledWith(
        '"locationOption"."optionKey"',
      );
    });
  });

  // SQL generated by TypeORM itself (entity metadata, no connection), which
  // the builder mocks above can't show.
  describe('countApplicantFilterOptions SQL', () => {
    let dataSource: DataSource;

    beforeAll(async () => {
      dataSource = new DataSource({
        type: 'postgres',
        entities: [join(__dirname, '../../../**/*.entity.ts')],
      });
      // Loads the entity metadata without connecting.
      await (
        dataSource as unknown as { buildMetadatas: () => Promise<void> }
      ).buildMetadatas();
    });

    it('joins the location options as a parenthesized subquery', async () => {
      const queries: [string, unknown[]][] = [];
      jest
        .spyOn(SelectQueryBuilder.prototype, 'getRawMany')
        .mockImplementation(function (this: SelectQueryBuilder<object>) {
          queries.push(this.getQueryAndParameters());
          return Promise.resolve([]);
        });

      await new JobApplicationRepository(
        dataSource.getRepository(JobApplicationEntity),
      ).countApplicantFilterOptions(
        { schoolId: 'school-1', managerId: 'manager-1' },
        { jobId: 'job-1', location: 'Austin', willingToRelocate: false },
      );

      const [sql, parameters] = queries[3];
      expect(sql).toMatch(/INNER JOIN \(SELECT MIN\(COALESCE\(/);
      expect(sql).toContain(
        ') "locationOption" ON "locationOption"."optionKey" IN (',
      );
      // Both the subquery and the outer query use the same bound filters.
      expect(sql.match(/"job_id" = \$\d/g)).toHaveLength(2);
      expect(sql).not.toContain(':jobId');
      expect(parameters).toContain('job-1');
      expect(parameters).not.toContain('Austin');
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
        'innerJoin',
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

      expect(queryBuilder.innerJoin).toHaveBeenCalledWith(
        'jobApplication.job',
        'job',
      );
      expect(queryBuilder.addSelect).toHaveBeenCalledWith('job');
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

    // Runs the location Brackets group against a recording builder.
    const locationPredicates = async (location: string) => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, { location });

      const brackets = queryBuilder.andWhere.mock.calls
        .map(([condition]: unknown[]) => condition)
        .find(
          (condition): condition is Brackets => condition instanceof Brackets,
        );
      const orWhere = jest.fn();
      const qb = { orWhere: orWhere.mockReturnValue({ orWhere }) };
      orWhere.mockReturnValue(qb);
      brackets?.whereFactory(qb as never);

      return orWhere.mock.calls as [string, Record<string, string>][];
    };

    it('matches city, state and country as whole values, not substrings', async () => {
      const predicates = await locationPredicates('Austin');

      // Equality, so "Austin" can't match "Austintown".
      expect(predicates).toHaveLength(3);
      ['city', 'state', 'country'].forEach((column, index) => {
        expect(predicates[index][0]).toMatch(
          new RegExp(
            `^LOWER\\(REGEXP_REPLACE\\(jobApplication\\.${column}, .*\\) = LOWER\\(:location\\)$`,
          ),
        );
      });
      for (const [sql, parameters] of predicates) {
        expect(sql).not.toMatch(/LIKE/i);
        expect(parameters).toEqual({ location: 'Austin' });
      }
    });

    it.each([['AUSTIN'], ['  austin  '], ['Austin ']])(
      'trims %j and leaves case folding to the database',
      async (location) => {
        const predicates = await locationPredicates(location);

        expect(predicates[0][1]).toEqual({ location: location.trim() });
      },
    );

    it('adds no location filter for a blank value', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, { location: '   ' });

      expect(andWhereSql(queryBuilder)).toEqual([
        'jobApplication.status != :draftStatus',
      ]);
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

    it('applies false profile flags and inclusive zero experience bounds', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {
        isAuthorizedToWork: false,
        willingToRelocate: false,
        minYearsOfExperience: 0,
        maxYearsOfExperience: 0,
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.isAuthorizedToWork = :isAuthorizedToWork',
        { isAuthorizedToWork: false },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.willingToRelocate = :willingToRelocate',
        { willingToRelocate: false },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.yearsOfExperience >= :minYearsOfExperience',
        { minYearsOfExperience: 0 },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.yearsOfExperience <= :maxYearsOfExperience',
        { maxYearsOfExperience: 0 },
      );
    });

    it('matches the role against current employment for the applicant contact', async () => {
      const queryBuilder = mockQueryBuilder();
      const subQuery = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getQuery: jest.fn().mockReturnValue('(SELECT 1)'),
      };
      const builder = { subQuery: jest.fn().mockReturnValue(subQuery) };

      await repository.findApplicants(owner, { currentRole: 'Teacher' });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(expect.any(Function), {
        currentRole: '%Teacher%',
      });
      const [condition] = queryBuilder.andWhere.mock.lastCall as [
        (qb: typeof builder) => string,
      ];
      expect(condition(builder)).toBe('EXISTS (SELECT 1)');
      expect(subQuery.from).toHaveBeenCalledWith(
        ContactEmploymentHistoryEntity,
        'currentJob',
      );
      expect(subQuery.where).toHaveBeenCalledWith(
        'currentJob.contactId = jobApplication.contactId',
      );
      expect(subQuery.andWhere).toHaveBeenCalledWith(
        'currentJob.currentlyWorking = true',
      );
      expect(subQuery.andWhere).toHaveBeenCalledWith(
        'currentJob.title ILIKE :currentRole',
      );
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
    it('applies false profile filters and zero experience bounds', async () => {
      const queryBuilder = mockQueryBuilder();

      await repository.findApplicants(owner, {
        isAuthorizedToWork: false,
        willingToRelocate: false,
        minYearsOfExperience: 0,
        maxYearsOfExperience: 0,
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.isAuthorizedToWork = :isAuthorizedToWork',
        { isAuthorizedToWork: false },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.willingToRelocate = :willingToRelocate',
        { willingToRelocate: false },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.yearsOfExperience >= :minYearsOfExperience',
        { minYearsOfExperience: 0 },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'jobApplication.yearsOfExperience <= :maxYearsOfExperience',
        { maxYearsOfExperience: 0 },
      );
    });

    it('matches the current role through a currently-working job', async () => {
      const queryBuilder = mockQueryBuilder();
      const subQuery: Record<string, jest.Mock> = {};
      for (const method of [
        'subQuery',
        'select',
        'from',
        'where',
        'andWhere',
      ]) {
        subQuery[method] = jest.fn().mockReturnValue(subQuery);
      }
      subQuery.getQuery = jest.fn().mockReturnValue('(sub)');

      await repository.findApplicants(owner, { currentRole: 'teacher' });

      const call = queryBuilder.andWhere.mock.calls.find(
        ([condition]: unknown[]) => typeof condition === 'function',
      ) as [(qb: unknown) => string, Record<string, string>];
      expect(call[1]).toEqual({ currentRole: '%teacher%' });
      expect(call[0](subQuery)).toBe('EXISTS (sub)');
      expect(subQuery.where).toHaveBeenCalledWith(
        'currentJob.contactId = jobApplication.contactId',
      );
      expect(subQuery.andWhere).toHaveBeenCalledWith(
        'currentJob.currentlyWorking = true',
      );
      expect(subQuery.andWhere).toHaveBeenCalledWith(
        'currentJob.title ILIKE :currentRole',
      );
    });
  });

  describe('findApplicantNavigation', () => {
    const owner: EmployerJobOwner = {
      schoolId: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
      managerId: 'b7c1f2aa-2d4e-4f7a-9a51-1c2d3e4f5a6b',
    };
    const jobApplicationId = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

    // Filtered query and the outer ranked query; row is what the outer
    // query finds for the applicant (undefined when not in the list).
    const mockQueries = (
      row: Record<string, unknown> | undefined,
      count = 0,
    ) => {
      const filtered: Record<string, jest.Mock> = {};
      for (const method of [
        'innerJoin',
        'where',
        'andWhere',
        'select',
        'addSelect',
      ]) {
        filtered[method] = jest.fn().mockReturnValue(filtered);
      }
      filtered.escape = jest.fn((name: string) => `"${name}"`);
      filtered.getQuery = jest.fn().mockReturnValue('SELECT filtered');
      filtered.getParameters = jest.fn().mockReturnValue({});
      filtered.getCount = jest.fn().mockResolvedValue(count);
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(filtered as never);

      const ranked: Record<string, jest.Mock> = {};
      for (const method of [
        'select',
        'addSelect',
        'from',
        'where',
        'setParameters',
      ]) {
        ranked[method] = jest.fn().mockReturnValue(ranked);
      }
      ranked.getRawOne = jest.fn().mockResolvedValue(row);
      Object.assign(ormRepository, {
        metadata: {
          findColumnWithPropertyName: (propertyName: string) => ({
            databaseName: propertyName,
          }),
        },
        manager: { createQueryBuilder: () => ranked },
      });

      return { filtered, ranked };
    };

    it('breaks ties on the id so equal sort values keep a stable order', async () => {
      const { filtered } = mockQueries({
        previousId: 'a',
        nextId: 'c',
        position: '2',
        total: '3',
      });

      await expect(
        repository.findApplicantNavigation(owner, jobApplicationId, {
          sortBy: ApplicantSortByEnum.EXPERIENCE,
          sortOrder: SortOrderEnum.ASC,
        }),
      ).resolves.toEqual({
        previousJobApplicationId: 'a',
        nextJobApplicationId: 'c',
        position: 2,
        total: 3,
      });
      expect(filtered.addSelect).toHaveBeenCalledWith(
        'LAG("jobApplication"."jobApplicationId") OVER (ORDER BY "jobApplication"."yearsOfExperience" ASC NULLS LAST, "jobApplication"."jobApplicationId" ASC)',
        'previous_id',
      );
    });

    it.each([
      ['first', { previousId: null, nextId: 'b', position: '1', total: '3' }],
      ['last', { previousId: 'b', nextId: null, position: '3', total: '3' }],
    ])('returns a null neighbour for the %s applicant', async (_, row) => {
      mockQueries(row);

      await expect(
        repository.findApplicantNavigation(owner, jobApplicationId, {}),
      ).resolves.toEqual({
        previousJobApplicationId: row.previousId,
        nextJobApplicationId: row.nextId,
        position: Number(row.position),
        total: 3,
      });
    });

    it('reports only the total when the applicant is outside the list', async () => {
      const { filtered } = mockQueries(undefined, 5);

      await expect(
        repository.findApplicantNavigation(owner, jobApplicationId, {
          stage: JobApplicationStatusEnum.HIRED,
        }),
      ).resolves.toEqual({
        previousJobApplicationId: null,
        nextJobApplicationId: null,
        position: null,
        total: 5,
      });
      expect(filtered.getCount).toHaveBeenCalledTimes(1);
    });
  });

  describe('findApplicantNavigation', () => {
    const owner: EmployerJobOwner = {
      schoolId: 'school-1',
      managerId: 'manager-1',
    };
    const filters = {
      sortBy: ApplicantSortByEnum.EXPERIENCE,
      sortOrder: SortOrderEnum.ASC,
      willingToRelocate: false,
    };
    const parameters = {
      ...owner,
      draftStatus: JobApplicationStatusEnum.DRAFT,
      willingToRelocate: false,
    };

    const mockNavigationQuery = (row?: ApplicantNavigationRow) => {
      const filtered = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        escape: jest.fn((name: string) => `"${name}"`),
        getQuery: jest.fn().mockReturnValue('SELECT ranked_applicants'),
        getParameters: jest.fn().mockReturnValue(parameters),
        getCount: jest.fn().mockResolvedValue(3),
      };
      const ranked = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        setParameters: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue(row),
      };
      const columns: Record<string, string> = {
        yearsOfExperience: 'years_of_experience',
        jobApplicationId: 'job_application_id',
      };
      jest
        .spyOn(ormRepository.metadata, 'findColumnWithPropertyName')
        .mockImplementation(
          (name) => ({ databaseName: columns[name] }) as never,
        );
      jest
        .spyOn(ormRepository, 'createQueryBuilder')
        .mockReturnValue(filtered as never);
      jest
        .spyOn(ormRepository.manager, 'createQueryBuilder')
        .mockReturnValue(ranked as never);
      return { filtered, ranked };
    };

    it.each([
      ['first', 'application-1', null, 'application-2', 1],
      ['middle', 'application-2', 'application-1', 'application-3', 2],
      ['last', 'application-3', 'application-2', null, 3],
    ])(
      'returns the %s applicant in stable order when experience is tied',
      async (_boundary, id, previousId, nextId, position) => {
        const { filtered, ranked } = mockNavigationQuery({
          previousId,
          nextId,
          position: String(position),
          total: '3',
        });

        await expect(
          repository.findApplicantNavigation(owner, id, filters),
        ).resolves.toEqual({
          previousJobApplicationId: previousId,
          nextJobApplicationId: nextId,
          position,
          total: 3,
        });

        const idColumn = '"jobApplication"."job_application_id"';
        const order = `"jobApplication"."years_of_experience" ASC NULLS LAST, ${idColumn} ASC`;
        expect(filtered.addSelect).toHaveBeenCalledWith(
          `LAG(${idColumn}) OVER (ORDER BY ${order})`,
          'previous_id',
        );
        expect(filtered.addSelect).toHaveBeenCalledWith(
          `LEAD(${idColumn}) OVER (ORDER BY ${order})`,
          'next_id',
        );
        expect(filtered.addSelect).toHaveBeenCalledWith(
          `ROW_NUMBER() OVER (ORDER BY ${order})`,
          'position',
        );
        expect(ranked.from).toHaveBeenCalledWith(
          '(SELECT ranked_applicants)',
          'ranked',
        );
        expect(ranked.where).toHaveBeenCalledWith(
          'ranked.id = :jobApplicationId',
          {
            jobApplicationId: id,
          },
        );
        expect(ranked.setParameters).toHaveBeenCalledWith(parameters);
        expect(filtered.getCount).not.toHaveBeenCalled();
      },
    );

    it('returns the filtered total and null navigation for an excluded applicant', async () => {
      const { filtered } = mockNavigationQuery();

      await expect(
        repository.findApplicantNavigation(owner, 'excluded', filters),
      ).resolves.toEqual({
        previousJobApplicationId: null,
        nextJobApplicationId: null,
        position: null,
        total: 3,
      });
      expect(filtered.where).toHaveBeenNthCalledWith(
        2,
        EMPLOYER_JOB_SCOPE,
        owner,
      );
      expect(filtered.andWhere.mock.calls).toEqual([
        [
          'jobApplication.status != :draftStatus',
          { draftStatus: JobApplicationStatusEnum.DRAFT },
        ],
        [
          'jobApplication.willingToRelocate = :willingToRelocate',
          { willingToRelocate: false },
        ],
        [
          'jobApplication.status != :draftStatus',
          { draftStatus: JobApplicationStatusEnum.DRAFT },
        ],
        [
          'jobApplication.willingToRelocate = :willingToRelocate',
          { willingToRelocate: false },
        ],
      ]);
      expect(filtered.getCount).toHaveBeenCalledTimes(1);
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
        'orderBy',
        'addOrderBy',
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
        ['contact.employmentHistories', 'employmentHistory'],
        ['contact.educations', 'education'],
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

  describe('submit', () => {
    const submission = {
      status: JobApplicationStatusEnum.APPLIED,
      appliedAt: new Date('2026-12-15T10:00:00Z'),
    };

    it('updates the application only while it is a draft', async () => {
      const update = jest
        .spyOn(ormRepository, 'update')
        .mockResolvedValue({ affected: 1, raw: [], generatedMaps: [] });

      await expect(
        repository.submit('application-1', submission),
      ).resolves.toBe(true);
      expect(update).toHaveBeenCalledWith(
        {
          jobApplicationId: 'application-1',
          status: JobApplicationStatusEnum.DRAFT,
        },
        submission,
      );
    });

    it('reports nothing submitted when the application is no longer a draft', async () => {
      jest
        .spyOn(ormRepository, 'update')
        .mockResolvedValue({ affected: 0, raw: [], generatedMaps: [] });

      await expect(
        repository.submit('application-1', submission),
      ).resolves.toBe(false);
    });
  });

  describe('updatePublic', () => {
    const jobApplicationId = 'application-1';
    let manager: DeepMocked<EntityManager>;

    const draft = (overrides: Partial<JobApplicationEntity> = {}) =>
      ({
        jobApplicationId,
        status: JobApplicationStatusEnum.DRAFT,
        resumeId: 'old-resume',
        coverLetterId: null,
        address: null,
        ...overrides,
      }) as JobApplicationEntity;

    beforeEach(() => {
      manager = createMock<EntityManager>();
      jest
        .mocked(ormRepository.manager.transaction)
        .mockImplementation(((
          work: (transactionManager: EntityManager) => Promise<unknown>,
        ) => work(manager)) as never);
      manager.merge.mockImplementation(
        (_entity: unknown, target: object, source: object) =>
          Object.assign(target, source),
      );
      manager.save.mockImplementation((entity: unknown) =>
        Promise.resolve(entity),
      );
    });

    it('locks the row and checks it is a draft before saving', async () => {
      const locked = draft();
      manager.findOne.mockResolvedValue(locked);
      manager.findOneOrFail.mockResolvedValue(draft());
      const checkIsDraft = jest.fn();

      const result = await repository.updatePublic(
        jobApplicationId,
        { firstName: 'Irshad' },
        { resumeId: 'new-resume' },
        checkIsDraft,
      );

      expect(manager.findOne).toHaveBeenCalledWith(JobApplicationEntity, {
        where: { jobApplicationId },
        lock: { mode: 'for_no_key_update' },
      });
      expect(checkIsDraft).toHaveBeenCalledWith(locked);
      expect(manager.save).toHaveBeenCalled();
      expect(result?.jobApplication).toMatchObject({
        firstName: 'Irshad',
        resumeId: 'new-resume',
      });
      expect(result?.replacedAttachmentIds).toEqual(['old-resume']);
    });

    it('saves nothing when the locked row is no longer a draft', async () => {
      manager.findOne.mockResolvedValue(
        draft({ status: JobApplicationStatusEnum.APPLIED }),
      );
      const rejection = new ConflictException('already submitted');

      await expect(
        repository.updatePublic(jobApplicationId, {}, {}, () => {
          throw rejection;
        }),
      ).rejects.toBe(rejection);
      expect(manager.save).not.toHaveBeenCalled();
    });

    it('returns undefined when the application does not exist', async () => {
      manager.findOne.mockResolvedValue(null);
      const checkIsDraft = jest.fn();

      await expect(
        repository.updatePublic(jobApplicationId, {}, {}, checkIsDraft),
      ).resolves.toBeUndefined();
      expect(checkIsDraft).not.toHaveBeenCalled();
      expect(manager.save).not.toHaveBeenCalled();
    });
  });
});
