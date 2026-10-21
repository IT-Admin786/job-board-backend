import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { createTestingModule } from '@/shared/modules';
import { ContactAddressesController } from './contact-addresses.controller';

describe('ContactAddressesController', () => {
  let controller: ContactAddressesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      imports: [ContactAddressesModule],
    });

    controller = module.get<ContactAddressesController>(
      ContactAddressesController,
    );
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
