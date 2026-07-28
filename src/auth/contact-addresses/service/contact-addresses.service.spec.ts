import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressesService } from './contact-addresses.service';

describe('ContactAddressesService', () => {
  let service: ContactAddressesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactAddressesService],
    }).compile();

    service = module.get<ContactAddressesService>(ContactAddressesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
