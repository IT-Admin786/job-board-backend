import { ContactAddressesService } from '@/auth/contact-addresses/service/contact-addresses.service';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressesController } from './contact-addresses.controller';

describe('ContactAddressesController', () => {
  let controller: ContactAddressesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactAddressesController],
      providers: [ContactAddressesService],
    }).compile();

    controller = module.get<ContactAddressesController>(
      ContactAddressesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
