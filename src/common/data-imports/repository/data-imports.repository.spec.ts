import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DataImportEntity } from '@/common/data-imports/entity';
import { DataImportRepository } from './data-imports.repository';

describe('DataImportRepository', () => {
  let repository: DataImportRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataImportRepository,
        {
          provide: getRepositoryToken(DataImportEntity, 'postgres'),
          useValue: createMock<Repository<DataImportEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<DataImportRepository>(DataImportRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
