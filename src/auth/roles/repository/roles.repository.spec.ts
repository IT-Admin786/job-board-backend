import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { createTestingModule } from '@/shared/modules';
import { RoleRepository } from './roles.repository';

describe('RoleRepository', () => {
  let repository: RoleRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [RoleEntity],
      providers: [RoleRepository],
    });

    repository = module.get<RoleRepository>(RoleRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
