import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypeRepository } from './certification-area-types.repository';

describe('CertificationAreaTypeRepository Integration Test', () => {
  let repository: CertificationAreaTypeRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificationAreaTypeRepository,
        {
          provide: getRepositoryToken(CertificationAreaTypeEntity, 'postgres'),
          useValue: createMock<Repository<CertificationAreaTypeEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<CertificationAreaTypeRepository>(
      CertificationAreaTypeRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
