import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobCategoriesService } from '@/job/job-categories/service';
import { JobCategoriesAdminController } from './job-categories.admin.controller';

describe('JobCategoriesAdminController', () => {
  let controller: JobCategoriesAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobCategoriesAdminController],
      providers: [
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobCategoriesAdminController>(
      JobCategoriesAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
