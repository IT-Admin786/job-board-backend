import { createMock } from '@golevelup/ts-jest';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import {
  ApplicantDetailsResponseDto,
  ApplicantScreeningAnswersResponseDto,
  ApplicantWithDocumentsResponseDto,
  FindApplicantsDto,
  FindRecentApplicantsDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationsService } from '@/job/job-application/service';
import {
  ApplicantSortByEnum,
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
        jobId: 'job-1',
        firstName: 'Jane',
        lastName: 'Doe',
        appliedAt: new Date('2026-10-01T10:30:00.000Z'),
        status: JobApplicationStatusEnum.APPLIED,
        job: {
          jobId: 'job-1',
          title: 'Special Education Teacher',
        } as JobEntity,
      } as JobApplicationEntity,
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

    it('inherits page and limit from BaseFilterRequestDto', () => {
      expect(
        plainToInstance(
          FindRecentApplicantsDto,
          { page: '3', limit: '25' },
          { enableImplicitConversion: true },
        ),
      ).toMatchObject({ page: 3, limit: 25 });
    });

    // Out-of-range values are clamped by paginate(), as on other list APIs.
    it.each([{ page: '0' }, { page: '-1' }, { limit: '0' }, { limit: '101' }])(
      'leaves out-of-range pagination to paginate() (%o)',
      async (query) => {
        await expect(validateQuery(query)).resolves.toHaveLength(0);
      },
    );

    it.each([
      ['page', { page: '1.5' }],
      ['page', { page: 'first' }],
      ['limit', { limit: '2.5' }],
      ['limit', { limit: 'all' }],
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

  it('returns applicants for the logged in employer', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { jobId: '2c115733-0117-4a56-a9ad-79854f41e8b5' };
    const data = [
      { jobApplicationId: 'application-1' } as JobApplicationEntity,
    ];
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicants')
      .mockResolvedValue({ data, total: 1 });

    await expect(controller.findAll(employer, dto)).resolves.toEqual({
      success: true,
      message: 'Applicants fetched successfully',
      data,
      total: 1,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, dto);
  });

  it('returns applicant filter counts for the logged in employer', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { willingToRelocate: true };
    const data = {
      stage: [],
      isAuthorizedToWork: [],
      willingToRelocate: [
        { value: true, count: 10 },
        { value: false, count: 5 },
      ],
      location: [],
      applicationDate: [],
    };
    const countSpy = jest
      .spyOn(jobApplicationsService, 'countApplicantFilterOptions')
      .mockResolvedValue(data);

    await expect(
      controller.countApplicantFilterOptions(employer, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant filter counts fetched successfully',
      data,
    });
    expect(countSpy).toHaveBeenCalledWith(employer, dto);
  });

  it('returns applicant locations for the logged in employer', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { jobId: '2c115733-0117-4a56-a9ad-79854f41e8b5' };
    const locations = [
      { city: 'Austin', count: 2 },
      { city: 'Boston', count: 1 },
    ];
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicantLocations')
      .mockResolvedValue(locations);

    await expect(
      controller.findApplicantLocations(employer, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant locations fetched successfully',
      data: locations,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, dto);
  });

  describe('applicants query validation', () => {
    const validateQuery = (query: Record<string, unknown>) =>
      validate(
        plainToInstance(FindApplicantsDto, query, {
          enableImplicitConversion: true,
        }),
      );

    it('accepts an empty query', async () => {
      await expect(validateQuery({})).resolves.toHaveLength(0);
    });

    it('accepts every filter together', async () => {
      await expect(
        validateQuery({
          jobId: '2c115733-0117-4a56-a9ad-79854f41e8b5',
          search: 'jane',
          stage: JobApplicationStatusEnum.HIRED,
          location: 'Austin',
          dateFrom: '2026-10-01',
          dateTo: '2026-10-31',
          page: '2',
          limit: '25',
        }),
      ).resolves.toHaveLength(0);
    });

    it('accepts every supported sort field and direction', async () => {
      for (const sortBy of Object.values(ApplicantSortByEnum)) {
        for (const sortOrder of Object.values(SortOrderEnum)) {
          await expect(
            validateQuery({ sortBy, sortOrder }),
          ).resolves.toHaveLength(0);
        }
      }
    });

    it.each([
      ['page', { page: 'first' }],
      ['limit', { limit: '2.5' }],
      ['sortBy', { sortBy: 'rating' }],
      ['sortBy', { sortBy: 'applied_at; DROP TABLE x' }],
      ['sortOrder', { sortOrder: 'sideways' }],
      ['stage', { stage: JobApplicationStatusEnum.DRAFT }],
      ['stage', { stage: 'unknown' }],
      ['jobId', { jobId: 'not-a-uuid' }],
      ['dateFrom', { dateFrom: 'yesterday' }],
      ['dateTo', { dateTo: '2026-13-40' }],
    ])('rejects an invalid %s (%o)', async (property, query) => {
      const errors = await validateQuery(query);

      expect(errors.map((error) => error.property)).toEqual([property]);
    });
  });

  it('returns applicant details for the logged in employer', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const jobApplicationId = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
    const data = { jobApplicationId } as ApplicantDetailsResponseDto;
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicantDetails')
      .mockResolvedValue(data);

    await expect(
      controller.findApplicantDetails(employer, jobApplicationId, {}),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant details fetched successfully',
      data,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, jobApplicationId, {});
  });

  it('returns the applicant screening answers in the standard response', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const jobApplicationId = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
    const data: ApplicantScreeningAnswersResponseDto = {
      jobApplicationId,
      matchScore: {
        percentage: null,
        matchedQuestions: 0,
        unmatchedQuestions: 0,
        notEvaluatedQuestions: 0,
        totalApplicableQuestions: 0,
      },
      questions: [],
    };
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicantScreeningAnswers')
      .mockResolvedValue(data);

    await expect(
      controller.findApplicantScreeningAnswers(employer, jobApplicationId),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant screening answers fetched successfully',
      data,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, jobApplicationId);
  });

  it('returns the applicant activity history in the pagination response', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const jobApplicationId = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
    const dto = { page: 1, limit: 10, sortOrder: SortOrderEnum.ASC };
    const data = [
      { jobApplicationActivityId: 'activity-1' },
    ] as JobApplicationActivityEntity[];
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicantActivities')
      .mockResolvedValue({ data, total: 1 });

    await expect(
      controller.findApplicantActivities(employer, jobApplicationId, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant activity history fetched successfully',
      data,
      total: 1,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, jobApplicationId, dto);
  });

  it('rejects an invalid activity history sort order', async () => {
    const errors = await validate(
      plainToInstance(FindJobApplicationActivityDto, { sortOrder: 'sideways' }),
    );

    expect(errors.map((error) => error.property)).toEqual(['sortOrder']);
  });

  it("returns all applicants' documents in the pagination response", async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { page: 1, limit: 10 };
    const data = [
      {
        jobApplicationId: 'application-1',
        resume: null,
        coverLetter: null,
        certifications: [],
      },
    ] as unknown as ApplicantWithDocumentsResponseDto[];
    const findSpy = jest
      .spyOn(jobApplicationsService, 'findApplicantsWithDocuments')
      .mockResolvedValue({ data, total: 1 });

    await expect(
      controller.findAllApplicantDocuments(employer, dto),
    ).resolves.toEqual({
      success: true,
      message: 'Applicant documents fetched successfully',
      data,
      total: 1,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, dto);
  });
});
