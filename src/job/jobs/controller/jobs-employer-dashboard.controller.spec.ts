import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindJobPerformanceDto,
  JobPerformanceResponseDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { JobPerformanceSortByEnum } from '@/job/jobs/types';
import { JobStatusEnum } from '@/job/types';
import { JobsEmployerController } from './jobs-employer-dashboard.controller';

describe('JobsController', () => {
  let controller: JobsEmployerController;
  let jobsService: JobsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsEmployerController],
      providers: [
        { provide: JobsService, useValue: createMock<JobsService>() },
      ],
    }).compile();

    controller = module.get<JobsEmployerController>(JobsEmployerController);
    jobsService = module.get<JobsService>(JobsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns job performance in the pagination format', async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { page: 2, limit: 5 };
    const data = [
      {
        jobId: 'job-1',
        title: 'Teacher',
        slug: 'teacher',
        status: null,
        totalApplicants: 2,
        postedOn: null,
        expiresAt: null,
        lastActivityAt: null,
        lastAppliedAt: null,
        school: null,
      },
    ];
    const findSpy = jest
      .spyOn(jobsService, 'findEmployerJobPerformance')
      .mockResolvedValue({ data, total: 6 });

    await expect(controller.findJobPerformance(employer, dto)).resolves.toEqual(
      {
        success: true,
        message: 'Job performance fetched successfully',
        data,
        total: 6,
      },
    );
    expect(findSpy).toHaveBeenCalledWith(employer, dto);
  });

  it("returns the employer's job", async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const data = {
      job: { jobId: 'job-1', title: 'Teacher' },
      recentApplications: [{ jobApplicationId: 'application-1' }],
    } as unknown as Awaited<ReturnType<JobsService['findOwnEmployerJob']>>;
    const findSpy = jest
      .spyOn(jobsService, 'findOwnEmployerJob')
      .mockResolvedValue(data);

    await expect(controller.findOne(employer, 'job-1')).resolves.toEqual({
      success: true,
      message: 'Job fetched successfully',
      data,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, 'job-1');
  });

  it("returns the employer's job preview", async () => {
    const employer = { schoolId: 'school-1' } as ContactEntity;
    const job = { jobId: 'job-1', similarJobs: [] } as unknown as Awaited<
      ReturnType<JobsService['findEmployerJobPreview']>
    >;
    const findSpy = jest
      .spyOn(jobsService, 'findEmployerJobPreview')
      .mockResolvedValue(job);

    await expect(controller.findPreview(employer, 'job-1')).resolves.toEqual({
      success: true,
      message: 'Job preview fetched successfully',
      data: job,
    });
    expect(findSpy).toHaveBeenCalledWith(employer, 'job-1');
  });

  describe('performance query validation', () => {
    const validateQuery = (query: Record<string, unknown>) =>
      validate(plainToInstance(FindJobPerformanceDto, query));

    it('accepts a request without a status', async () => {
      await expect(validateQuery({})).resolves.toHaveLength(0);
    });

    it('accepts a known job status', async () => {
      await expect(
        validateQuery({ status: JobStatusEnum.OPEN }),
      ).resolves.toHaveLength(0);
    });

    it('accepts the last activity sort', async () => {
      await expect(
        validateQuery({ sortBy: JobPerformanceSortByEnum.LAST_ACTIVITY }),
      ).resolves.toHaveLength(0);
    });

    it('accepts the last applied sort', async () => {
      await expect(
        validateQuery({ sortBy: JobPerformanceSortByEnum.LAST_APPLIED }),
      ).resolves.toHaveLength(0);
    });

    it('rejects an unknown job status', async () => {
      const errors = await validateQuery({ status: 'archived' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('status');
      expect(errors[0].constraints).toHaveProperty('isEnum');
    });
  });

  it('documents jobId as a required string in the response', () => {
    const properties = Reflect.getMetadata(
      'swagger/apiModelProperties',
      JobPerformanceResponseDto.prototype,
      'jobId',
    ) as { required?: boolean; example?: string };

    // Swagger treats a property as required unless required is false.
    expect(properties.required).not.toBe(false);
    expect(properties.example).toBe('40d625c5-3af1-46ee-8ab9-4414825fb7c6');
  });
});
