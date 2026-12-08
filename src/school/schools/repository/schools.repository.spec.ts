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
    let getRawAndEntities: jest.SpyInstance;
    let getCount: jest.SpyInstance;

    const builtQuery = () =>
      getRawAndEntities.mock.contexts[0] as SelectQueryBuilder<SchoolEntity>;

    beforeEach(() => {
      getCount = jest
        .spyOn(SelectQueryBuilder.prototype, 'getCount')
        .mockResolvedValue(0);
      getRawAndEntities = jest
        .spyOn(SelectQueryBuilder.prototype, 'getRawAndEntities')
        .mockResolvedValue({ entities: [], raw: [] });
    });

    it('returns each school with its open jobs count and the total', async () => {
      const firstSchool = { schoolId: 'school-1' } as SchoolEntity;
      const secondSchool = { schoolId: 'school-2' } as SchoolEntity;
      getCount.mockResolvedValue(12);
      getRawAndEntities.mockResolvedValue({
        entities: [firstSchool, secondSchool],
        raw: [
          { school_school_id: 'school-1', open_jobs_count: '4' },
          { school_school_id: 'school-2', open_jobs_count: '0' },
        ],
      });

      await expect(repository.findAllPublic({})).resolves.toEqual([
        [
          { schoolId: 'school-1', openJobsCount: 4 },
          { schoolId: 'school-2', openJobsCount: 0 },
        ],
        12,
      ]);
    });

    it('matches counts by school when the hiring join repeats a school', async () => {
      const school = { schoolId: 'school-1' } as SchoolEntity;
      getRawAndEntities.mockResolvedValue({
        entities: [school],
        raw: [
          { school_school_id: 'school-1', open_jobs_count: '2' },
          { school_school_id: 'school-1', open_jobs_count: '2' },
        ],
      });

      await expect(
        repository.findAllPublic({ isHiringOnly: true }),
      ).resolves.toEqual([[{ schoolId: 'school-1', openJobsCount: 2 }], 0]);
    });

    it('counts with the same query it loads', async () => {
      await repository.findAllPublic({ stateCode: 'TX' });

      expect(getCount.mock.contexts[0]).toBe(builtQuery());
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

    it('loads the school with its address and district', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).toContain('"school"."cover_image_url" AS');
      expect(sql).toContain('"address"."city" AS');
      expect(sql).toContain('"district"."name" AS');
    });

    it('counts the open, non-deleted jobs of each school', async () => {
      await repository.findAllPublic({});

      const query = builtQuery();

      expect(query.getQuery()).toContain(
        '(SELECT COUNT(*) AS "count" FROM "job"."jobs" "job" WHERE ( "job"."school_id" = "school"."school_id" AND "job"."status" = :openStatus ) AND ( "job"."deleted_at" IS NULL )) AS "open_jobs_count"',
      );
      expect(query.getParameters()).toMatchObject({ openStatus: 'open' });
    });

    it('applies no optional filter when none is given', async () => {
      await repository.findAllPublic({});

      const sql = builtQuery().getQuery();

      expect(sql).not.toContain('ILIKE');
      expect(sql).not.toContain(':stateCode');
      expect(sql).not.toContain(':zipCode');
      expect(sql).not.toContain('ST_DWithin');
      expect(sql).not.toContain(':...types');
      expect(sql).not.toContain(':levels');
      expect(sql).not.toContain('"openJob"');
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

    it('lists only the schools in the zip code', async () => {
      await repository.findAllPublic({ zipCode: '77002' });

      const query = builtQuery();

      expect(query.getQuery()).toContain('"address"."zip_code" = :zipCode');
      expect(query.getParameters()).toMatchObject({ zipCode: '77002' });
    });

    it('filters by distance from the coordinates', async () => {
      await repository.findAllPublic({
        coordinates: { latitude: 29.76, longitude: -95.37 },
        radialDistanceInMiles: 10,
      });

      const query = builtQuery();

      expect(query.getQuery()).toContain(
        'ST_DWithin(address.location::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius)',
      );
      expect(query.getParameters()).toMatchObject({
        lng: -95.37,
        lat: 29.76,
        radius: 10 * 1609.34,
      });
    });

    it('uses a 25 mile radius when none is given', async () => {
      await repository.findAllPublic({
        coordinates: { latitude: 29.76, longitude: -95.37 },
      });

      expect(builtQuery().getParameters()).toMatchObject({
        radius: 25 * 1609.34,
      });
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

    it('joins the open, non-deleted jobs when hiring only', async () => {
      await repository.findAllPublic({ isHiringOnly: true });

      expect(builtQuery().getQuery()).toContain(
        'INNER JOIN "job"."jobs" "openJob" ON "openJob"."school_id"="school"."school_id" AND ( "openJob"."status" = :openStatus AND "openJob"."deleted_at" IS NULL)',
      );
    });

    it('keeps schools without open jobs when hiring only is false', async () => {
      await repository.findAllPublic({ isHiringOnly: false });

      expect(builtQuery().getQuery()).not.toContain('"openJob"');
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

      expect(query.getQuery()).toContain('INNER JOIN "job"."jobs" "openJob"');
      expect(query.getQuery()).toContain(
        '"school"."verified_at" IS NOT NULL AND ("school"."name" ILIKE :search',
      );
      expect(query.getQuery()).toContain(
        'AND "address"."state_code" = :stateCode AND "school"."type" IN (:...types) AND "school"."levels" && CAST(:levels AS "school"."schools_levels_enum"[])',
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
        'ORDER BY "open_jobs_count" DESC, "school"."name" ASC, "school"."school_id" ASC',
      );
    });

    it('sorts by most open jobs when asked', async () => {
      await repository.findAllPublic({
        sortBy: SchoolSortByEnum.MOST_OPEN_JOBS,
      });

      expect(builtQuery().getQuery()).toContain(
        'ORDER BY "open_jobs_count" DESC, "school"."name" ASC, "school"."school_id" ASC',
      );
    });

    it('sorts by name', async () => {
      await repository.findAllPublic({ sortBy: SchoolSortByEnum.NAME_A_TO_Z });

      expect(builtQuery().getQuery()).toMatch(
        /ORDER BY "school"\."name" ASC, "school"\."school_id" ASC$/,
      );
    });

    it('sorts the largest schools first, unknown sizes last', async () => {
      await repository.findAllPublic({ sortBy: SchoolSortByEnum.LARGEST });

      expect(builtQuery().getQuery()).toContain(
        'ORDER BY "school"."student_count" DESC NULLS LAST, "school"."name" ASC, "school"."school_id" ASC',
      );
    });

    it('returns the first page of the default size', async () => {
      await repository.findAllPublic({});

      const query = builtQuery();

      expect(query.expressionMap.skip).toBe(0);
      expect(query.expressionMap.take).toBe(10);
    });

    it('pages with paginate', async () => {
      await repository.findAllPublic({ page: 3, limit: 20 });

      const query = builtQuery();

      expect(query.expressionMap.skip).toBe(40);
      expect(query.expressionMap.take).toBe(20);
    });

    it('caps the page size at 100', async () => {
      await repository.findAllPublic({ limit: 500 });

      expect(builtQuery().expressionMap.take).toBe(100);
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
});
