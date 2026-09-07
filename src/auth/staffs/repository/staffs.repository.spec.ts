import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import { createTestingModule } from '@/shared/modules';
import { StaffRepository } from './staffs.repository';

describe('StaffRepository', () => {
  let repository: StaffRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [StaffEntity],
      providers: [StaffRepository],
    });

    repository = module.get<StaffRepository>(StaffRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
