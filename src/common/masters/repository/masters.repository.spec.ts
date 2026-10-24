import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MasterEntity } from '@/common/masters/entity';
import { MasterRepository } from './masters.repository';

describe('MasterRepository Integration Test', () => {
  let repository: MasterRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MasterRepository,
        {
          provide: getRepositoryToken(MasterEntity, 'postgres'),
          useValue: createMock<Repository<MasterEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<MasterRepository>(MasterRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
