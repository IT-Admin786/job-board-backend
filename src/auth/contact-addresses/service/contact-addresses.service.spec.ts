import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { createTestingModule } from '@/shared/modules';
import { ContactAddressesService } from './contact-addresses.service';

describe('ContactAddressesService', () => {
  let service: ContactAddressesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      imports: [ContactAddressesModule],
    });

    service = module.get<ContactAddressesService>(ContactAddressesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
