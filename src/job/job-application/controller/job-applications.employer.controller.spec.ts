import { createMock } from '@golevelup/ts-jest';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindRecentApplicantsDto } from '@/job/job-application/dto';
import { JobApplicationsService } from '@/job/job-application/service';
import {
  RecentApplicantSortByEnum,
  SortOrderEnum,
} from '@/job/job-application/types';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { EmployerJwtAuthGuard } from '@/shared/modules/authentication/guard';
import { JobApplicationsEmployerController } from './job-applications.employer.controller';

describe('JobApplicationsEmployerController', () => {
  let controller: JobApplicationsEmployerController;
  let jobApplicationsService: JobApplicationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobApplicationsEmployerController],
      providers: [
        {
          provide: JobApplicationsService,
          useValue: createMock<JobApplicationsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobApplicationsEmployerController>(
      JobApplicationsEmployerController,
    );
    jobApplicationsService = module.get<JobApplicationsService>(
      JobApplicationsService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('is protected by the employer auth guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      JobApplicationsEmployerController,
    ) as unknown[];

    expect(guards).toContain(EmployerJwtAuthGuard);
  });

  it('returns recent applicants for the logged in employer', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { page: 2, limit: 1 };
    const data = [
      {
        jobApplicationId: 'application-1',
        candidateName: 'Jane Doe',
        jobId: 'job-1',
        job: {
          jobId: 'job-1',
          title: 'Special Education Teacher',
        } as JobEntity,
        applicationDate: new Date('2026-10-01T10:30:00.000Z'),
        currentStage: JobApplicationStatusEnum.APPLIED,
      },
    ];
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findRecentApplicants')
      .mockResolvedValue({ data, total: 3 });

    await expect(controller.findRecent(employer, dto)).resolves.toEqual({
      success: true,
      message: 'Recent applicants fetched successfully',
      data,
      total: 3,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, dto);
  });

  describe('query validation', () => {
    const validateQuery = (query: Record<string, unknown>) =>
      validate(
        plainToInstance(FindRecentApplicantsDto, query, {
          enableImplicitConversion: true,
        }),
      );

    it('accepts an empty query', async () => {
      await expect(validateQuery({})).resolves.toHaveLength(0);
    });

    it('accepts every supported sort field and direction', async () => {
      for (const sortBy of Object.values(RecentApplicantSortByEnum)) {
        for (const sortOrder of Object.values(SortOrderEnum)) {
          await expect(
            validateQuery({ sortBy, sortOrder, page: '2', limit: '100' }),
          ).resolves.toHaveLength(0);
        }
      }
    });

    it.each([
      ['page', { page: '0' }],
      ['page', { page: '-1' }],
      ['page', { page: '1.5' }],
      ['limit', { limit: '0' }],
      ['limit', { limit: '101' }],
      ['sortBy', { sortBy: 'email' }],
      ['sortBy', { sortBy: 'applied_at; DROP TABLE x' }],
      ['sortOrder', { sortOrder: 'sideways' }],
      ['status', { status: JobApplicationStatusEnum.DRAFT }],
      ['status', { status: 'unknown' }],
      ['jobId', { jobId: 'not-a-uuid' }],
    ])('rejects an invalid %s (%o)', async (property, query) => {
      const errors = await validateQuery(query);

      expect(errors.map((error) => error.property)).toEqual([property]);
    });
  });
});
