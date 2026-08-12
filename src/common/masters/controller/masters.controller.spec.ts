import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MastersController } from '@/common/masters/controller';
import { MasterEntity } from '@/common/masters/entity';
import { MasterRepository } from '@/common/masters/repository';
import { MastersService } from '@/common/masters/service';
import { createTestingModule } from '@/shared/modules';

describe('MastersController', () => {
  let controller: MastersController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MasterEntity],
      providers: [MastersService, MasterRepository],
      controllers: [MastersController],
    });

    controller = module.get(MastersController);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
