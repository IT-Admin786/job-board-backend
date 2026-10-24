import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreaRepository } from './certification-areas.repository';

describe('CertificationAreaRepository Integration Test', () => {
  let repository: CertificationAreaRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificationAreaRepository,
        {
          provide: getRepositoryToken(CertificationAreaEntity, 'postgres'),
          useValue: createMock<Repository<CertificationAreaEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<CertificationAreaRepository>(
      CertificationAreaRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
