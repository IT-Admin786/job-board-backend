import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoryRepository } from './job-categories.repository';

describe('JobCategoryRepository', () => {
  let repository: JobCategoryRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobCategoryRepository,
        {
          provide: getRepositoryToken(JobCategoryEntity, 'postgres'),
          useValue: createMock<Repository<JobCategoryEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobCategoryRepository>(JobCategoryRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
