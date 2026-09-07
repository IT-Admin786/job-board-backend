import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { AddressEntity } from '@/school/addresses/entity';
import { AddressRepository } from '@/school/addresses/repository';
import { createTestingModule } from '@/shared/modules';
import { AddressesService } from './addresses.service';

describe('AddressesService', () => {
  let service: AddressesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [AddressEntity],
      providers: [AddressRepository, AddressesService],
    });

    service = module.get(AddressesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
