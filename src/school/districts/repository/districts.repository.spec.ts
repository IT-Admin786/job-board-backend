import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DistrictEntity } from '@/school/districts/entity';
import { DistrictRepository } from './districts.repository';

describe('DistrictRepository', () => {
  let repository: DistrictRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DistrictRepository,
        {
          provide: getRepositoryToken(DistrictEntity, 'postgres'),
          useValue: createMock<Repository<DistrictEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<DistrictRepository>(DistrictRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
