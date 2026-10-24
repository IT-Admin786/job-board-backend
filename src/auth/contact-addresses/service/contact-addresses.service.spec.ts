import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { ContactsService } from '@/auth/contacts/service';
import { ContactAddressesService } from './contact-addresses.service';

describe('ContactAddressesService', () => {
  let service: ContactAddressesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactAddressesService,
        {
          provide: ContactAddressRepository,
          useValue: createMock<ContactAddressRepository>(),
        },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
      ],
    }).compile();

    service = module.get<ContactAddressesService>(ContactAddressesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
