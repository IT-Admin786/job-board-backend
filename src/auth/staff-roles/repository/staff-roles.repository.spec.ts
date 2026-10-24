import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from './staff-roles.repository';

describe('StaffRoleRepository', () => {
  let repository: StaffRoleRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffRoleRepository,
        {
          provide: getRepositoryToken(StaffRoleEntity, 'postgres'),
          useValue: createMock<Repository<StaffRoleEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<StaffRoleRepository>(StaffRoleRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
