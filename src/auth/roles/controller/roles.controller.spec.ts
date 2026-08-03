import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from '@/auth/roles/repository';
import { RolesService } from '@/auth/roles/service';
import { createTestingModule } from '@/shared/modules';
import { RolesController } from './roles.controller';

describe('RolesController', () => {
  let controller: RolesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      controllers: [RolesController],
      entities: [RoleEntity],
      providers: [RoleRepository, RolesService],
    });

    controller = module.get<RolesController>(RolesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
