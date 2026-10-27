import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobsService } from '@/job/jobs/service';
import { JobsEmployerController } from './jobs-employer-dashboard.controller';

describe('JobsController', () => {
  let controller: JobsEmployerController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsEmployerController],
      providers: [
        { provide: JobsService, useValue: createMock<JobsService>() },
      ],
    }).compile();

    controller = module.get<JobsEmployerController>(JobsEmployerController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
