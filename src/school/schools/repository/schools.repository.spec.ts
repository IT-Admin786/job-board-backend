import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';
import { SchoolRepository } from './schools.repository';

describe('SchoolRepository', () => {
  let repository: SchoolRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchoolRepository,
        {
          provide: getRepositoryToken(SchoolEntity, 'postgres'),
          useValue: createMock<Repository<SchoolEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<SchoolRepository>(SchoolRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
