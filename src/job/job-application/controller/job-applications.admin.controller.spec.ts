import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobApplicationsService } from '@/job/job-application/service';
import { JobApplicationsAdminController } from './job-applications.admin.controller';

describe('JobApplicationsAdminController', () => {
  let controller: JobApplicationsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobApplicationsAdminController],
      providers: [
        {
          provide: JobApplicationsService,
          useValue: createMock<JobApplicationsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobApplicationsAdminController>(
      JobApplicationsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
