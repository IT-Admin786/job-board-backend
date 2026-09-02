import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { StaffRolesService } from '@/auth/staff-roles/service';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffRepository } from '@/auth/staffs/repository';
import { StaffsService } from '@/auth/staffs/service';
import { createTestingModule } from '@/shared/modules';
import { StaffsController } from './staffs.controller';

describe('StaffsController', () => {
  let controller: StaffsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      controllers: [StaffsController],
      entities: [StaffEntity, StaffRoleEntity],
      providers: [
        StaffRepository,
        StaffsService,
        StaffRoleRepository,
        StaffRolesService,
      ],
    });

    controller = module.get<StaffsController>(StaffsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
