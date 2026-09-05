import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { ContactsService } from '@/auth/contacts/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from '@/auth/roles/repository';
import { RolesService } from '@/auth/roles/service';
import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { StaffRolesService } from '@/auth/staff-roles/service';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffRepository } from '@/auth/staffs/repository';
import { StaffsService } from '@/auth/staffs/service';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobsService } from '@/job/jobs/service';
import { AddressEntity } from '@/school/addresses/entity';
import { AddressRepository } from '@/school/addresses/repository';
import { AddressesService } from '@/school/addresses/service';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolRepository } from '@/school/schools/repository';
import { SchoolsService } from '@/school/schools/service';
import { createTestingModule } from '@/shared/modules';
import { JobsPublicController } from './jobs-public.controller';

describe('JobsController', () => {
  let controller: JobsPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [
        JobEntity,
        AddressEntity,
        ContactEntity,
        RoleEntity,
        SchoolEntity,
        StaffEntity,
        StaffRoleEntity,
      ],
      controllers: [JobsPublicController],
      providers: [
        JobsService,
        JobRepository,
        AddressRepository,
        AddressesService,
        ContactRepository,
        ContactsService,
        RoleRepository,
        RolesService,
        SchoolRepository,
        SchoolsService,
        StaffRepository,
        StaffsService,
        StaffRoleRepository,
        StaffRolesService,
      ],
    });

    controller = module.get(JobsPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
