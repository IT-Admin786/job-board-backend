import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StateEntity } from '@/common/states/entity';
import { StateRepository } from '@/common/states/repository';
import { createTestingModule } from '@/shared/modules';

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
