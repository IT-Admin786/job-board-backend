import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileRepository } from './job-profiles.repository';

describe('JobProfileRepository Integration Test', () => {
  let repository: JobProfileRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobProfileRepository,
        {
          provide: getRepositoryToken(JobProfileEntity, 'postgres'),
          useValue: createMock<Repository<JobProfileEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobProfileRepository>(JobProfileRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
