import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypeRepository } from './school-types.repository';

describe('SchoolTypeRepository Integration Test', () => {
  let repository: SchoolTypeRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchoolTypeRepository,
        {
          provide: getRepositoryToken(SchoolTypeEntity, 'postgres'),
          useValue: createMock<Repository<SchoolTypeEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<SchoolTypeRepository>(SchoolTypeRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
