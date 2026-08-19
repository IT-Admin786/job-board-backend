import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictAddressEntity } from '@/school/district-addresses/entity';
import { createTestingModule } from '@/shared/modules';
import { DistrictAddressRepository } from './district-addresses.repository';

describe('DistrictAddressRepository Integration Test', () => {
  let service: DistrictAddressRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [DistrictAddressEntity],
      providers: [DistrictAddressRepository],
    });

    service = module.get(DistrictAddressRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
