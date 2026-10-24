import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobsService } from '@/job/jobs/service';
import { JobsPublicController } from './jobs-public.controller';

describe('JobsController', () => {
  let controller: JobsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsPublicController],
      providers: [
        { provide: JobsService, useValue: createMock<JobsService>() },
      ],
    }).compile();

    controller = module.get<JobsPublicController>(JobsPublicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
