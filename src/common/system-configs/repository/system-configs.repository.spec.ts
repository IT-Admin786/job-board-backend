import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigRepository } from '@/common/system-configs/repository';

describe('RepositoryService', () => {
  let repository: SystemConfigRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemConfigRepository,
        {
          provide: getRepositoryToken(SystemConfigEntity, 'postgres'),
          useValue: createMock<Repository<SystemConfigEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<SystemConfigRepository>(SystemConfigRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
