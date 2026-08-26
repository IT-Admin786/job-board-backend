import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AddressEntity } from '@/school/addresses/entity';
import { AddressRepository } from '@/school/addresses/repository';
import { AddressesService } from '@/school/addresses/service';
import { createTestingModule } from '@/shared/modules';
import { AddressesController } from './addresses.controller';

describe('AddressesController', () => {
  let controller: AddressesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [AddressEntity],
      providers: [AddressesService, AddressRepository],
      controllers: [AddressesController],
    });

    controller = module.get(AddressesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
