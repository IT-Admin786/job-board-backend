import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobCategoriesService } from '@/job/job-categories/service';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfilesService } from './job-profiles.service';

describe('JobProfilesService', () => {
  let service: JobProfilesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobProfilesService,
        {
          provide: JobProfileRepository,
          useValue: createMock<JobProfileRepository>(),
        },
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
      ],
    }).compile();

    service = module.get<JobProfilesService>(JobProfilesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
