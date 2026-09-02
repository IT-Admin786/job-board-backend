import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { createTestingModule } from '@/shared/modules';
import { StaffRolesService } from './staff-roles.service';

describe('StaffRolesService', () => {
  let service: StaffRolesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [StaffRoleEntity],
      providers: [StaffRoleRepository, StaffRolesService],
    });

    service = module.get<StaffRolesService>(StaffRolesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
