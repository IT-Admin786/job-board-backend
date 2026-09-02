import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { StaffRolesService } from '@/auth/staff-roles/service';
import { createTestingModule } from '@/shared/modules';
import { StaffRolesController } from './staff-roles.controller';

describe('StaffRolesController', () => {
  let controller: StaffRolesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      controllers: [StaffRolesController],
      entities: [StaffRoleEntity],
      providers: [StaffRoleRepository, StaffRolesService],
    });

    controller = module.get<StaffRolesController>(StaffRolesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
