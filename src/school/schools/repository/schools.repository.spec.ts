import { join } from 'path';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, SelectQueryBuilder } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';
import {
  SchoolLevelEnum,
  SchoolSortByEnum,
  SchoolTypeEnum,
} from '@/shared/types';
import { SchoolRepository } from './schools.repository';

// Same expression the openJobsCount virtual column selects.
const OPEN_JOBS_COUNT_SELECT = `(SELECT COUNT(*)::int FROM "job"."jobs" job WHERE job.school_id = "school".school_id AND job.status = 'open' AND job.deleted_at IS NULL) AS "school_openJobsCount"`;

// Builds the real TypeORM queries from the entity metadata and checks the SQL
// they produce. No database connection is opened: the methods that would run
// a query are stubbed and the query builder they were called on is inspected.
describe('SchoolRepository public queries', () => {
  let dataSource: DataSource;
  let repository: SchoolRepository;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      entities: [join(__dirname, '../../../**/*.entity.ts')],
    });
    // Builds the entity metadata without connecting.
    await (
      dataSource as unknown as { buildMetadatas: () => Promise<void> }
    ).buildMetadatas();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchoolRepository,
        {
          provide: getRepositoryToken(SchoolEntity, 'postgres'),
          useValue: dataSource.getRepository(SchoolEntity),
        },
      ],
    }).compile();

    repository = module.get<SchoolRepository>(SchoolRepository);
  });

  describe('findAllPublic', () => {
    let getManyAndCount: jest.SpyInstance;

    const builtQuery = () =>
      getManyAndCount.mock.contexts[0] as SelectQueryBuilder<SchoolEntity>;

    beforeEach(() => {
      getManyAndCount = jest
        .spyOn(SelectQueryBuilder.prototype, 'getManyAndCount')
        .mockResolvedValue([[], 0]);
    });

    it('returns the schools and total it loads', async () => {
      const school = { schoolId: 'school-1' } as SchoolEntity;
      getManyAndCount.mockResolvedValue([[school], 1]);

      await expect(repository.findAllPublic({})).resolves.toEqual([
        [school],
        1,
      ]);
    });

    it('lists only verified, non-deleted schools', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).toContain('"school"."verified_at" IS NOT NULL');
      expect(sql).toContain('"school"."deleted_at" IS NULL');
    });

    it('keeps a school whose address or district is deleted', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).toContain(
        'LEFT JOIN "school"."addresses" "address" ON "address"."address_id"="school"."address_id" AND ("address"."deleted_at" IS NULL)',
      );
      expect(sql).toContain(
        'LEFT JOIN "school"."districts" "district" ON "district"."district_id"="school"."district_id" AND ("district"."deleted_at" IS NULL)',
      );
    });

    it('selects the open jobs count of open, non-deleted jobs', async () => {
      await repository.findAllPublic({});

      expect(builtQuery().getQuery()).toContain(OPEN_JOBS_COUNT_SELECT);
    });

    it('selects the public columns and leaves out private ones', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).toContain('"school"."cover_image_url" AS');
      expect(sql).toContain('"school"."type" AS');
      expect(sql).toContain('"school"."levels" AS');
      expect(sql).toContain('"school"."student_count" AS');
      expect(sql).toContain('"district"."name" AS');
      expect(sql).toContain('"address"."state_code" AS');
      expect(sql).not.toContain('"school"."contact_mobile"');
      expect(sql).not.toContain('"school"."marketing_subscribed_at"');
      expect(sql).not.toContain('"school"."created_by"');
      expect(sql).not.toContain('"school"."verified_at" AS');
      expect(sql).not.toContain('"address"."address_line_1"');
      expect(sql).not.toContain('"address"."zip_code"');
      expect(sql).not.toContain('"address"."location"');
    });

    it('applies no optional filter when none is given', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).not.toContain('ILIKE');
      expect(sql).not.toContain(':stateCode');
      expect(sql).not.toContain(':...types');
      expect(sql).not.toContain(':levels');
      expect(sql).not.toContain('EXISTS');
    });

    it('searches the school name, district name, city and state', async () => {
      await repository.findAllPublic({ search: 'oak' });

      const query = builtQuery();

      expect(query.getQuery()).toContain(
        '("school"."name" ILIKE :search OR "district"."name" ILIKE :search OR "address"."city" ILIKE :search OR "address"."state" ILIKE :search)',
      );
      expect(query.getParameters()).toMatchObject({ search: '%oak%' });
    });

    it('filters by state code', async () => {
      await repository.findAllPublic({ stateCode: 'TX' });

      const query = builtQuery();

      expect(query.getQuery()).toContain('"address"."state_code" = :stateCode');
      expect(query.getParameters()).toMatchObject({ stateCode: 'TX' });
    });

    it('filters by any of the school types', async () => {
      await repository.findAllPublic({
        types: [SchoolTypeEnum.PUBLIC, SchoolTypeEnum.CHARTER],
      });

      const query = builtQuery();

      expect(query.getQuery()).toContain('"school"."type" IN (:...types)');
      expect(query.getParameters()).toMatchObject({
        types: [SchoolTypeEnum.PUBLIC, SchoolTypeEnum.CHARTER],
      });
    });

    it('filters by any of the levels, cast to the levels enum', async () => {
      await repository.findAllPublic({
        levels: [SchoolLevelEnum.MIDDLE, SchoolLevelEnum.HIGH],
      });

      const query = builtQuery();

      expect(query.getQuery()).toContain(
        '"school"."levels" && CAST(:levels AS "school"."schools_levels_enum"[])',
      );
      expect(query.getParameters()).toMatchObject({
        levels: [SchoolLevelEnum.MIDDLE, SchoolLevelEnum.HIGH],
      });
    });

    it('ignores empty type and level lists', async () => {
      await repository.findAllPublic({ types: [], levels: [] });

      const sql = builtQuery().getQuery();

      expect(sql).not.toContain(':...types');
      expect(sql).not.toContain(':levels');
    });

    it('keeps only schools with an open job when hiring only', async () => {
      await repository.findAllPublic({ isHiringOnly: true });

      const query = builtQuery();

      expect(query.getQuery()).toContain('EXISTS (');
      expect(query.getQuery()).toContain('"openJob"."status" = :openStatus');
      expect(query.getQuery()).toContain('"openJob"."deleted_at" IS NULL');
      expect(query.getParameters()).toMatchObject({ openStatus: 'open' });
    });

    it('keeps schools without open jobs when hiring only is false', async () => {
      await repository.findAllPublic({ isHiringOnly: false });

      expect(builtQuery().getQuery()).not.toContain('EXISTS');
    });

    it('combines every filter', async () => {
      await repository.findAllPublic({
        search: 'oak',
        stateCode: 'CA',
        types: [SchoolTypeEnum.PRIVATE],
        levels: [SchoolLevelEnum.K_12],
        isHiringOnly: true,
      });

      const query = builtQuery();

      expect(query.getQuery()).toContain(
        '"school"."verified_at" IS NOT NULL AND ("school"."name" ILIKE :search',
      );
      expect(query.getQuery()).toContain(
        'AND "address"."state_code" = :stateCode AND "school"."type" IN (:...types) AND "school"."levels" && CAST(:levels AS "school"."schools_levels_enum"[]) AND EXISTS (',
      );
      expect(query.getParameters()).toMatchObject({
        search: '%oak%',
        stateCode: 'CA',
        types: [SchoolTypeEnum.PRIVATE],
        levels: [SchoolLevelEnum.K_12],
        openStatus: 'open',
      });
    });

    it('sorts by most open jobs by default', async () => {
      await repository.findAllPublic({});

      expect(builtQuery().getQuery()).toContain(
        'ORDER BY "school_openJobsCount" DESC, "school_name" ASC, "school_school_id" ASC',
      );
    });

    it('sorts by most open jobs when asked', async () => {
      await repository.findAllPublic({
        sortBy: SchoolSortByEnum.MOST_OPEN_JOBS,
      });

      expect(builtQuery().getQuery()).toContain(
        'ORDER BY "school_openJobsCount" DESC, "school_name" ASC, "school_school_id" ASC',
      );
    });

    it('sorts by name', async () => {
      await repository.findAllPublic({ sortBy: SchoolSortByEnum.NAME_A_TO_Z });

      const sql = builtQuery().getQuery();

      expect(sql).toContain(
        'ORDER BY "school_name" ASC, "school_school_id" ASC',
      );
      expect(sql).not.toContain('ORDER BY "school_openJobsCount"');
    });

    it('sorts the largest schools first, unknown sizes last', async () => {
      await repository.findAllPublic({ sortBy: SchoolSortByEnum.LARGEST });

      expect(builtQuery().getQuery()).toContain(
        'ORDER BY "school_student_count" DESC NULLS LAST, "school_name" ASC, "school_school_id" ASC',
      );
    });

    it('returns the first page of the default size', async () => {
      await repository.findAllPublic({});

      expect(builtQuery().getQuery()).toMatch(/LIMIT 10 OFFSET 0$/);
    });

    it('pages with offset and limit', async () => {
      await repository.findAllPublic({ page: 3, limit: 20 });

      expect(builtQuery().getQuery()).toMatch(/LIMIT 20 OFFSET 40$/);
    });

    it('caps the page size at 100', async () => {
      await repository.findAllPublic({ limit: 500 });

      expect(builtQuery().getQuery()).toContain('LIMIT 100');
    });
  });

  describe('getPublicSummary', () => {
    it('counts verified schools and the open jobs at them', async () => {
      const getCount = jest
        .spyOn(SelectQueryBuilder.prototype, 'getCount')
        .mockResolvedValueOnce(14)
        .mockResolvedValueOnce(62);

      await expect(repository.getPublicSummary()).resolves.toEqual({
        totalSchools: 14,
        totalOpenJobs: 62,
      });

      const schoolQuery = getCount.mock
        .contexts[0] as SelectQueryBuilder<SchoolEntity>;
      const jobQuery = getCount.mock
        .contexts[1] as SelectQueryBuilder<SchoolEntity>;

      expect(schoolQuery.getQuery()).toContain(
        'WHERE ( "school"."verified_at" IS NOT NULL ) AND ( "school"."deleted_at" IS NULL )',
      );
      expect(jobQuery.getQuery()).toContain('FROM "job"."jobs" "job"');
      expect(jobQuery.getQuery()).toContain(
        'INNER JOIN "school"."schools" "school" ON "school"."school_id"="job"."school_id" AND ("school"."deleted_at" IS NULL)',
      );
      expect(jobQuery.getQuery()).toContain(
        '"job"."status" = :openStatus AND "school"."verified_at" IS NOT NULL',
      );
      expect(jobQuery.getQuery()).toContain('"job"."deleted_at" IS NULL');
      expect(jobQuery.getParameters()).toMatchObject({ openStatus: 'open' });
    });
  });

  describe('findPublicStates', () => {
    it('lists each state with a verified school once, by name', async () => {
      const states = [{ state: 'Texas', stateCode: 'TX' }];
      const getRawMany = jest
        .spyOn(SelectQueryBuilder.prototype, 'getRawMany')
        .mockResolvedValue(states);

      await expect(repository.findPublicStates()).resolves.toBe(states);

      const sql = (
        getRawMany.mock.contexts[0] as SelectQueryBuilder<SchoolEntity>
      ).getQuery();

      expect(sql).toContain(
        'SELECT "address"."state" AS "state", "address"."state_code" AS "stateCode"',
      );
      expect(sql).toContain(
        'INNER JOIN "school"."addresses" "address" ON "address"."address_id"="school"."address_id" AND ("address"."deleted_at" IS NULL)',
      );
      expect(sql).toContain(
        '"school"."verified_at" IS NOT NULL AND "address"."state_code" IS NOT NULL',
      );
      expect(sql).toContain('"school"."deleted_at" IS NULL');
      expect(sql).toContain(
        'GROUP BY "address"."state", "address"."state_code" ORDER BY "address"."state" ASC',
      );
    });
  });
});
