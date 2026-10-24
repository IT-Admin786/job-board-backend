import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobProfilesService } from '@/job/job-profiles/service';
import { JobProfilesController } from './job-profiles-admin.controller';

describe('JobProfilesController', () => {
  let controller: JobProfilesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobProfilesController],
      providers: [
        {
          provide: JobProfilesService,
          useValue: createMock<JobProfilesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobProfilesController>(JobProfilesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
