import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { StaffRolesService } from '@/auth/staff-roles/service';
import { StaffRepository } from '@/auth/staffs/repository';
import { StaffsService } from './staffs.service';

describe('StaffsService', () => {
  let service: StaffsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffsService,
        { provide: StaffRepository, useValue: createMock<StaffRepository>() },
        {
          provide: StaffRolesService,
          useValue: createMock<StaffRolesService>(),
        },
      ],
    }).compile();

    service = module.get<StaffsService>(StaffsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
