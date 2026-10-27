import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from './contact-addresses.repository';

describe('ContactAddressRepository', () => {
  let repository: ContactAddressRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactAddressRepository,
        {
          provide: getRepositoryToken(ContactAddressEntity, 'postgres'),
          useValue: createMock<Repository<ContactAddressEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<ContactAddressRepository>(ContactAddressRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
