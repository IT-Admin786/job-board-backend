import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SystemConfigsService } from '@/common/system-configs/service';
import { createTestingModule } from '@/shared/modules';
import { SystemConfigEntity } from '../entity';
import { SystemConfigRepository } from '../repository';
import { SystemConfigsController } from './system-configs.controller';

describe('SystemConfigsController', () => {
  let controller: SystemConfigsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SystemConfigEntity],
      controllers: [SystemConfigsController],
      providers: [SystemConfigsService, SystemConfigRepository],
    });

    controller = module.get(SystemConfigsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
