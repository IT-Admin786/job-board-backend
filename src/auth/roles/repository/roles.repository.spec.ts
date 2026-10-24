import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from './roles.repository';

describe('RoleRepository', () => {
  let repository: RoleRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoleRepository,
        {
          provide: getRepositoryToken(RoleEntity, 'postgres'),
          useValue: createMock<Repository<RoleEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<RoleRepository>(RoleRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
