import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { StateEntity } from '@/common/states/entity';
import { StateRepository } from '@/common/states/repository';
import { StatesService } from '@/common/states/service';
import { createTestingModule } from '@/shared/modules';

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
