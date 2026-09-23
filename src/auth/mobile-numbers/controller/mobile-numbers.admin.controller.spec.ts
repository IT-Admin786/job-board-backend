import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { createTestingModule } from '@/shared/modules';
import { MobileNumbersController } from './mobile-numbers.admin.controller';

describe('MobileNumbersController', () => {
  let controller: MobileNumbersController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MobileNumberEntity],
      controllers: [MobileNumbersController],
      providers: [MobileNumbersService, MobileNumberRepository],
    });

    controller = module.get(MobileNumbersController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
