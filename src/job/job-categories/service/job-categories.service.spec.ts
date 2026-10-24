import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobCategoryRepository } from '@/job/job-categories/repository';
import { JobCategoriesService } from './job-categories.service';

describe('JobCategoriesService', () => {
  let service: JobCategoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobCategoriesService,
        {
          provide: JobCategoryRepository,
          useValue: createMock<JobCategoryRepository>(),
        },
      ],
    }).compile();

    service = module.get<JobCategoriesService>(JobCategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
