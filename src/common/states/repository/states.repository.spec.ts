import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { StateRepository } from '@/common/states/repository';
import { createTestingModule } from '@/shared/modules';
import { StateEntity } from '@/common/states/entities';

describe('StateRepository Integration Test', () => {
  let service: StateRepository;

  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [StateEntity],
      providers: [StateRepository],
    });

    service = module.get(StateRepository);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
