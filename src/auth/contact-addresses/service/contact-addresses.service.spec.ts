import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { createTestingModule } from '@/shared/modules';
import { ContactAddressesService } from './contact-addresses.service';

describe('ContactAddressesService', () => {
  let service: ContactAddressesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactAddressEntity],
      providers: [ContactAddressRepository, ContactAddressesService],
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
