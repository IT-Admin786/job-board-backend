import { createMock } from '@golevelup/ts-jest';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { FindSchoolPublicDto } from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import {
  SchoolLevelEnum,
  SchoolSortByEnum,
  SchoolTypeEnum,
} from '@/shared/types';
import { SchoolsPublicController } from './schools.public.controller';

// Same options as the global pipe in main.ts.
const validationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});

const parseQuery = (query: Record<string, unknown>) =>
  validationPipe.transform(query, {
    type: 'query',
    metatype: FindSchoolPublicDto,
  }) as Promise<FindSchoolPublicDto>;

const rejectionMessages = async (query: Record<string, unknown>) => {
  const error = (await parseQuery(query).catch(
    (caught: unknown) => caught,
  )) as BadRequestException;

  expect(error).toBeInstanceOf(BadRequestException);

  return (error.getResponse() as { message: string[] }).message;
};

describe('SchoolsPublicController', () => {
  let controller: SchoolsPublicController;

  const schoolsService = createMock<SchoolsService>();

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SchoolsPublicController],
      providers: [{ provide: SchoolsService, useValue: schoolsService }],
    }).compile();

    controller = module.get<SchoolsPublicController>(SchoolsPublicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('passes the parsed query to the service and returns its page', async () => {
      const school = { schoolId: 'school-1' } as SchoolEntity;
      schoolsService.findAllPublic.mockResolvedValue({
        data: [school],
        total: 1,
      });
      const dto = await parseQuery({
        types: 'charter',
        levels: ['middle', 'high'],
        isHiringOnly: 'true',
        sortBy: 'largest',
        page: '2',
      });

      await expect(controller.findAll(dto)).resolves.toEqual({
        success: true,
        message: 'Schools fetched successfully',
        data: [school],
        total: 1,
      });
      expect(schoolsService.findAllPublic).toHaveBeenCalledWith({
        types: [SchoolTypeEnum.CHARTER],
        levels: [SchoolLevelEnum.MIDDLE, SchoolLevelEnum.HIGH],
        isHiringOnly: true,
        sortBy: SchoolSortByEnum.LARGEST,
        page: 2,
      });
    });
  });

  describe('getSummary', () => {
    it('returns the summary from the service', async () => {
      schoolsService.getPublicSummary.mockResolvedValue({
        totalSchools: 14,
        totalOpenJobs: 62,
      });

      await expect(controller.getSummary()).resolves.toEqual({
        success: true,
        message: 'School summary fetched successfully',
        data: { totalSchools: 14, totalOpenJobs: 62 },
      });
    });
  });

  describe('findStates', () => {
    it('returns the states from the service', async () => {
      schoolsService.findPublicStates.mockResolvedValue([
        { state: 'Texas', stateCode: 'TX' },
      ]);

      await expect(controller.findStates()).resolves.toEqual({
        success: true,
        message: 'School states fetched successfully',
        data: [{ state: 'Texas', stateCode: 'TX' }],
      });
    });
  });

  describe('list query validation', () => {
    it('accepts an empty query', async () => {
      await expect(parseQuery({})).resolves.toEqual({});
    });

    it('turns a single type into a list', async () => {
      await expect(parseQuery({ types: 'public' })).resolves.toEqual({
        types: [SchoolTypeEnum.PUBLIC],
      });
    });

    it('keeps repeated types as a list', async () => {
      await expect(
        parseQuery({ types: ['public', 'private'] }),
      ).resolves.toEqual({
        types: [SchoolTypeEnum.PUBLIC, SchoolTypeEnum.PRIVATE],
      });
    });

    it('turns a single level into a list', async () => {
      await expect(parseQuery({ levels: 'k_12' })).resolves.toEqual({
        levels: [SchoolLevelEnum.K_12],
      });
    });

    it('keeps repeated levels as a list', async () => {
      await expect(
        parseQuery({ levels: ['elementary', 'middle'] }),
      ).resolves.toEqual({
        levels: [SchoolLevelEnum.ELEMENTARY, SchoolLevelEnum.MIDDLE],
      });
    });

    it('rejects an unknown type', async () => {
      await expect(rejectionMessages({ types: 'magnet' })).resolves.toEqual([
        expect.stringContaining('types'),
      ]);
    });

    it('rejects an unknown type among known ones', async () => {
      await expect(
        rejectionMessages({ types: ['public', 'magnet'] }),
      ).resolves.toEqual([expect.stringContaining('types')]);
    });

    it('rejects an unknown level', async () => {
      await expect(rejectionMessages({ levels: 'college' })).resolves.toEqual([
        expect.stringContaining('levels'),
      ]);
    });

    it('reads isHiringOnly=true as true', async () => {
      await expect(parseQuery({ isHiringOnly: 'true' })).resolves.toEqual({
        isHiringOnly: true,
      });
    });

    it('reads isHiringOnly=false as false', async () => {
      await expect(parseQuery({ isHiringOnly: 'false' })).resolves.toEqual({
        isHiringOnly: false,
      });
    });

    it('rejects an isHiringOnly that is not a boolean', async () => {
      await expect(rejectionMessages({ isHiringOnly: 'yes' })).resolves.toEqual(
        [expect.stringContaining('isHiringOnly')],
      );
    });

    it('leaves sortBy unset so the repository default applies', async () => {
      const dto = await parseQuery({});

      expect(dto.sortBy).toBeUndefined();
    });

    it('accepts the most open jobs sort', async () => {
      await expect(parseQuery({ sortBy: 'most_open_jobs' })).resolves.toEqual({
        sortBy: SchoolSortByEnum.MOST_OPEN_JOBS,
      });
    });

    it('accepts the name sort', async () => {
      await expect(parseQuery({ sortBy: 'name_a_to_z' })).resolves.toEqual({
        sortBy: SchoolSortByEnum.NAME_A_TO_Z,
      });
    });

    it('accepts the largest sort', async () => {
      await expect(parseQuery({ sortBy: 'largest' })).resolves.toEqual({
        sortBy: SchoolSortByEnum.LARGEST,
      });
    });

    it('rejects an unknown sort', async () => {
      await expect(rejectionMessages({ sortBy: 'newest' })).resolves.toEqual([
        expect.stringContaining('sortBy'),
      ]);
    });

    it('keeps the search and state code', async () => {
      await expect(
        parseQuery({ search: 'oak', stateCode: 'TX' }),
      ).resolves.toEqual({ search: 'oak', stateCode: 'TX' });
    });

    it('rejects an unknown query parameter', async () => {
      await expect(rejectionMessages({ district: 'x' })).resolves.toEqual([
        expect.stringContaining('district'),
      ]);
    });
  });
});
