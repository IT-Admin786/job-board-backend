import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplateRepository } from './job-profile-templates.repository';

describe('JobProfileTemplateRepository Integration Test', () => {
  let repository: JobProfileTemplateRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobProfileTemplateRepository,
        {
          provide: getRepositoryToken(JobProfileTemplateEntity, 'postgres'),
          useValue: createMock<Repository<JobProfileTemplateEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobProfileTemplateRepository>(
      JobProfileTemplateRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
