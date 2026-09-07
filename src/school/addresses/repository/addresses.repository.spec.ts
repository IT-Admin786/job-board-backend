import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AddressEntity } from '@/school/addresses/entity';
import { createTestingModule } from '@/shared/modules';
import { AddressRepository } from './addresses.repository';

describe('AddressRepository Integration Test', () => {
  let service: AddressRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [AddressEntity],
      providers: [AddressRepository],
    });

    service = module.get(AddressRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
