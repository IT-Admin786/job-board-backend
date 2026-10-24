import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from './jobs.repository';

describe('JobRepository Integration Test', () => {
  let repository: JobRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobRepository,
        {
          provide: getRepositoryToken(JobEntity, 'postgres'),
          useValue: createMock<Repository<JobEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobRepository>(JobRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
