import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DataSource, Repository } from 'typeorm';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { FindAllBlogsOptions } from '@/blog/blogs/types';
import { BlogFilterStatusEnum } from '@/blog/types';
import { BlogRepository } from './blogs.repository';

describe('BlogRepository', () => {
  let repository: BlogRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogRepository,
        {
          provide: getRepositoryToken(BlogEntity, 'postgres'),
          useValue: createMock<Repository<BlogEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogRepository>(BlogRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  it('should allow archived as a valid status filter for admin blogs', async () => {
    const dto = plainToInstance(FindBlogDto, {
      status: 'archived',
      jobCategoryId: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });
});

// Runs the real findAll query builder against TypeORM metadata without a
// database. The fake query runner records every SQL statement sent and
// answers the count query with countResult.
describe('BlogRepository findAll job category SQL', () => {
  let dataSource: DataSource;
  let executed: string[];
  let countResult: string;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      entities: [__dirname + '/../../../**/*.entity.ts'],
    });
    // Builds the entity metadata only; no connection is opened.
    await (
      dataSource as unknown as { buildMetadatas(): Promise<void> }
    ).buildMetadatas();

    const queryRunner = {
      isReleased: false,
      isTransactionActive: false,
      data: {},
      release: () => Promise.resolve(),
      query: (sql: string) => {
        executed.push(sql);

        const records = sql.includes('"cnt"') ? [{ cnt: countResult }] : [];

        return Promise.resolve({ records });
      },
    };
    dataSource.createQueryRunner = () => queryRunner as never;
  });

  beforeEach(() => {
    executed = [];
    countResult = '0';
  });

  const findAll = (dto: Partial<FindBlogDto>, options?: FindAllBlogsOptions) =>
    new BlogRepository(dataSource.getRepository(BlogEntity)).findAll(
      dto,
      options,
    );

  const jobCategoryJoin = (sql: string) =>
    sql.match(
      /(INNER|LEFT) JOIN "job"\."job-categories" "jobCategory" ON [^)]*\)/,
    )?.[0];

  it('inner joins non-soft-deleted job categories for the admin listing', async () => {
    await findAll({}, { onlyWithJobCategory: true });

    expect(jobCategoryJoin(executed[0])).toBe(
      'INNER JOIN "job"."job-categories" "jobCategory" ON "jobCategory"."job_category_id"="blog"."job_category_id" AND ("jobCategory"."deleted_at" IS NULL)',
    );
  });

  it('still selects the job category fields for the admin listing', async () => {
    await findAll({}, { onlyWithJobCategory: true });

    expect(executed[0]).toContain(
      '"jobCategory"."job_category_id" AS "jobCategory_job_category_id"',
    );
    expect(executed[0]).toContain('"jobCategory"."name" AS "jobCategory_name"');
  });

  it('applies the inner join to the count and the paginated page query', async () => {
    countResult = '25';

    const [, total] = await findAll(
      { page: 2, limit: 10 },
      { onlyWithJobCategory: true },
    );

    expect(total).toBe(25);

    const countQuery = executed.find((sql) => sql.includes('"cnt"'));
    const pageQuery = executed.find((sql) => /LIMIT|OFFSET/.test(sql));

    expect(countQuery).toBeDefined();
    expect(pageQuery).toBeDefined();
    expect(jobCategoryJoin(countQuery!)).toMatch(/^INNER JOIN/);
    expect(jobCategoryJoin(pageQuery!)).toMatch(/^INNER JOIN/);
    expect(pageQuery).toMatch(/LIMIT 10 OFFSET 10/);
  });

  it('keeps the search, status and job category filters with the inner join', async () => {
    await findAll(
      {
        search: 'autism',
        status: BlogFilterStatusEnum.PUBLISHED,
        jobCategoryId: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
      },
      { onlyWithJobCategory: true },
    );

    expect(jobCategoryJoin(executed[0])).toMatch(/^INNER JOIN/);
    expect(executed[0]).toContain('"blog"."status" = $');
    expect(executed[0]).toContain('"blog"."job_category_id" = $');
  });

  it.each([
    ['no options', undefined],
    ['the public listing options', { withActiveCategories: true }],
  ])(
    'keeps the left join with %s',
    async (_, options?: FindAllBlogsOptions) => {
      await findAll({}, options);

      expect(jobCategoryJoin(executed[0])).toBe(
        'LEFT JOIN "job"."job-categories" "jobCategory" ON "jobCategory"."job_category_id"="blog"."job_category_id" AND ("jobCategory"."deleted_at" IS NULL)',
      );
    },
  );
});
