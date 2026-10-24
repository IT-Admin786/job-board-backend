import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitRepository } from './benefits.repository';

describe('BenefitRepository Integration Test', () => {
  let repository: BenefitRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BenefitRepository,
        {
          provide: getRepositoryToken(BenefitEntity, 'postgres'),
          useValue: createMock<Repository<BenefitEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BenefitRepository>(BenefitRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
