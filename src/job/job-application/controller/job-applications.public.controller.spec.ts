import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import {
  JobApplicationsService,
  ResumeService,
} from '@/job/job-application/service';
import { JobApplicationsPublicController } from './job-applications.public.controller';

describe('JobApplicationsPublicController', () => {
  let controller: JobApplicationsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobApplicationsPublicController],
      providers: [
        { provide: ResumeService, useValue: createMock<ResumeService>() },
        {
          provide: JobApplicationsService,
          useValue: createMock<JobApplicationsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobApplicationsPublicController>(
      JobApplicationsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
