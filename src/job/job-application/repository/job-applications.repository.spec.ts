import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from './job-applications.repository';

describe('JobApplicationRepository', () => {
  let repository: JobApplicationRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationRepository,
        {
          provide: getRepositoryToken(JobApplicationEntity, 'postgres'),
          useValue: createMock<Repository<JobApplicationEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobApplicationRepository>(JobApplicationRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
