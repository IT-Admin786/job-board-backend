import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { ContactAddressImport } from '@/auth/contact-addresses/types';
import { ContactsService } from '@/auth/contacts/service';
import { ContactAddressesService } from './contact-addresses.service';

function address(label: string): ContactAddressImport {
  return {
    contactId: 'contact-1',
    label,
    city: 'Austin',
    state: 'Texas',
    country: 'USA',
    countryCode: 'USA',
    zipCode: '73301',
  };
}

describe('ContactAddressesService', () => {
  let service: ContactAddressesService;
  let repository: DeepMocked<ContactAddressRepository>;
  const manager = createMock<EntityManager>();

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
    repository = module.get(ContactAddressRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('importMany', () => {
    it('creates new labels and skips the rest with the reason', async () => {
      repository.findAllByContactIdsWithDeleted.mockResolvedValue([
        {
          contactId: 'contact-1',
          label: 'Home',
          deletedAt: null,
        } as ContactAddressEntity,
        {
          contactId: 'contact-1',
          label: 'Office',
          deletedAt: new Date(),
        } as ContactAddressEntity,
      ]);

      const result = await service.importMany(
        [
          address('home'),
          address('office'),
          address('Cabin'),
          address('cabin'),
        ],
        manager,
      );

      expect(result).toEqual({
        created: 1,
        skipped: [
          {
            index: 0,
            message:
              'An address with the label "home" already exists for this contact.',
          },
          {
            index: 1,
            message:
              'A deleted address with the label "office" exists for this contact.',
          },
          {
            index: 3,
            message:
              'An earlier row already adds the address label "cabin" for this contact.',
          },
        ],
      });
      expect(repository.insertMany).toHaveBeenCalledWith(
        [{ ...address('Cabin'), location: null }],
        manager,
      );
    });
  });
});
