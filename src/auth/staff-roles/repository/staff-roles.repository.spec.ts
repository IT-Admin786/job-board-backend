import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { createTestingModule } from '@/shared/modules';
import { StaffRoleRepository } from './staff-roles.repository';

describe('StaffRoleRepository', () => {
  let repository: StaffRoleRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [StaffRoleEntity],
      providers: [StaffRoleRepository],
    });

    repository = module.get<StaffRoleRepository>(StaffRoleRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
