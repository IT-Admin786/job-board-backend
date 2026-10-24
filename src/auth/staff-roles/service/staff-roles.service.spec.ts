import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { StaffRoleRepository } from '@/auth/staff-roles/repository';
import { StaffRolesService } from './staff-roles.service';

describe('StaffRolesService', () => {
  let service: StaffRolesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffRolesService,
        {
          provide: StaffRoleRepository,
          useValue: createMock<StaffRoleRepository>(),
        },
      ],
    }).compile();

    service = module.get<StaffRolesService>(StaffRolesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
