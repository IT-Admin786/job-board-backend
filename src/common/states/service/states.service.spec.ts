import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { StatesService } from '@/common/states/service';
import { createTestingModule } from '@/shared/modules';
import { StateEntity } from '@/common/states/entities';
import { StateRepository } from '@/common/states/repository';

describe('StatesService', () => {
  let service: StatesService;

  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [StateEntity],
      providers: [StatesService, StateRepository],
    });

    service = module.get(StatesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
