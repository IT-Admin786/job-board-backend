import { Test, TestingModule } from '@nestjs/testing';

import { RolePermissionsService } from '@/auth/role-permissions/service';
import { RolePermissionsController } from './role-permissions.controller';

describe('RolePermissionsController', () => {
  let controller: RolePermissionsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolePermissionsController],
      providers: [RolePermissionsService],
    }).compile();

    controller = module.get<RolePermissionsController>(
      RolePermissionsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
