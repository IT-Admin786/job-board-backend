import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictAddressEntity } from '@/school/district-addresses/entity';
import { DistrictAddressRepository } from '@/school/district-addresses/repository';
import { DistrictAddressesService } from '@/school/district-addresses/service';
import { createTestingModule } from '@/shared/modules';
import { DistrictAddressesController } from './district-addresses.controller';

describe('DistrictAddressesController', () => {
  let controller: DistrictAddressesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [DistrictAddressEntity],
      providers: [DistrictAddressesService, DistrictAddressRepository],
      controllers: [DistrictAddressesController],
    });

    controller = module.get(DistrictAddressesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
