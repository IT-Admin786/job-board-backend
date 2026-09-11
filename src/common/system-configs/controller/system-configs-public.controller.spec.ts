import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigRepository } from '@/common/system-configs/repository';
import { SystemConfigsService } from '@/common/system-configs/service';
import { createTestingModule } from '@/shared/modules';
import { SystemConfigsPublicController } from './system-configs-public.controller';

describe('SystemConfigsPublicController', () => {
  let controller: SystemConfigsPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SystemConfigEntity],
      controllers: [SystemConfigsPublicController],
      providers: [SystemConfigsService, SystemConfigRepository],
    });

    controller = module.get(SystemConfigsPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
