import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobBenefitTemplateRepository } from './job-benefit-templates.repository';

describe('JobBenefitTemplateRepository Integration Test', () => {
  let repository: JobBenefitTemplateRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobBenefitTemplateRepository,
        {
          provide: getRepositoryToken(JobBenefitTemplateEntity, 'postgres'),
          useValue: createMock<Repository<JobBenefitTemplateEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobBenefitTemplateRepository>(
      JobBenefitTemplateRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
