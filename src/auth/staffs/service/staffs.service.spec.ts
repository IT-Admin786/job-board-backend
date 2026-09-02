import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { StaffRolesService } from '@/auth/staff-roles/service';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffRepository } from '@/auth/staffs/repository';
import { createTestingModule } from '@/shared/modules';
import { StaffsService } from './staffs.service';

describe('StaffsService', () => {
  let service: StaffsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [StaffEntity, StaffRoleEntity],
      providers: [
        StaffRepository,
        StaffsService,
        StaffRoleRepository,
        StaffRolesService,
      ],
    });

    service = module.get<StaffsService>(StaffsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
