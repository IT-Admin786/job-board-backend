import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobProfileTemplatesService } from '@/job/job-profile-templates/service';
import { JobProfileTemplatesController } from './job-profile-templates-admin.controller';

describe('JobProfileTemplatesController', () => {
  let controller: JobProfileTemplatesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobProfileTemplatesController],
      providers: [
        {
          provide: JobProfileTemplatesService,
          useValue: createMock<JobProfileTemplatesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobProfileTemplatesController>(
      JobProfileTemplatesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
