import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MasterEntity } from '@/common/masters/entity';
import { createTestingModule } from '@/shared/modules';
import { MasterRepository } from './masters.repository';

describe('MasterRepository Integration Test', () => {
  let repository: MasterRepository;

  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MasterEntity],
      providers: [MasterRepository],
    });

    repository = module.get(MasterRepository);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
