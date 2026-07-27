import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { StatesController } from '@/common/states/controller';
import { StatesService } from '@/common/states/service';
import { createTestingModule } from '@/shared/modules';
import { StateEntity } from '@/common/states/entities';
import { StateRepository } from '@/common/states/repository';

describe('StatesController', () => {
  let controller: StatesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [StateEntity],
      controllers: [StatesController],
      providers: [StatesService, StateRepository],
    });

    controller = module.get(StatesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
