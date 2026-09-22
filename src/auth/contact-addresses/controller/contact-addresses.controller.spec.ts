import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { ContactAddressesService } from '@/auth/contact-addresses/service/contact-addresses.service';
import { createTestingModule } from '@/shared/modules';
import { ContactAddressesController } from './contact-addresses.controller';

describe('ContactAddressesController', () => {
  let controller: ContactAddressesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactAddressEntity],
      controllers: [ContactAddressesController],
      providers: [ContactAddressRepository, ContactAddressesService],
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
