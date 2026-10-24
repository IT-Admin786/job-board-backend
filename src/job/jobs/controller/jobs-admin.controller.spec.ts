import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobsService } from '@/job/jobs/service';
import { JobsAdminController } from './jobs-admin.controller';

describe('JobsController', () => {
  let controller: JobsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsAdminController],
      providers: [
        { provide: JobsService, useValue: createMock<JobsService>() },
      ],
    }).compile();

    controller = module.get<JobsAdminController>(JobsAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
