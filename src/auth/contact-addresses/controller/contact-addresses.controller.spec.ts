import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactAddressesController } from './contact-addresses.controller';

describe('ContactAddressesController', () => {
  let controller: ContactAddressesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactAddressesController],
      providers: [
        {
          provide: ContactAddressesService,
          useValue: createMock<ContactAddressesService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactAddressesController>(
      ContactAddressesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
