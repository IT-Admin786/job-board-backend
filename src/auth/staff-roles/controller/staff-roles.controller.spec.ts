import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { StaffRolesService } from '@/auth/staff-roles/service';
import { StaffRolesController } from './staff-roles.controller';

describe('StaffRolesController', () => {
  let controller: StaffRolesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffRolesController],
      providers: [
        {
          provide: StaffRolesService,
          useValue: createMock<StaffRolesService>(),
        },
      ],
    }).compile();

    controller = module.get<StaffRolesController>(StaffRolesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
