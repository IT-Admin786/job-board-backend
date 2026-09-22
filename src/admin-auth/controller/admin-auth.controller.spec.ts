import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { createTestingModule } from '@/shared/modules';
import { AdminAuthController } from './admin-auth.controller';

describe('AdminAuthController', () => {
  let controller: AdminAuthController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      imports: [AdminAuthModule],
    });

    controller = module.get<AdminAuthController>(AdminAuthController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
