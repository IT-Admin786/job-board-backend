import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobCategoriesService } from '@/job/job-categories/service';
import { JobCategoriesPublicController } from './job-categories.public.controller';

describe('JobCategoriesPublicController', () => {
  let controller: JobCategoriesPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobCategoriesPublicController],
      providers: [
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobCategoriesPublicController>(
      JobCategoriesPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
