import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobsService } from '@/job/jobs/service';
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
        status: null,
        totalApplicants: 2,
        postedOn: null,
        expiresAt: null,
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
});
