import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictAddressEntity } from '@/school/district-addresses/entity';
import { DistrictAddressRepository } from '@/school/district-addresses/repository';
import { createTestingModule } from '@/shared/modules';
import { DistrictAddressesService } from './district-addresses.service';

describe('DistrictAddressesService', () => {
  let service: DistrictAddressesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [DistrictAddressEntity],
      providers: [DistrictAddressRepository, DistrictAddressesService],
    });

    service = module.get(DistrictAddressesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
