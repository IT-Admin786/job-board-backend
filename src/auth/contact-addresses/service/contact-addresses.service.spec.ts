import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException } from '@nestjs/common';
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

  describe('create', () => {
    const dto = {
      contactId: 'contact-1',
      label: 'Office',
      city: 'Austin',
      state: 'Texas',
      country: 'USA',
      countryCode: 'USA',
      zipCode: '73301',
    };

    beforeEach(() => {
      repository.withLockedContact.mockImplementation((_, work) =>
        work(manager),
      );
    });

    it('checks the label and inserts under the contact lock', async () => {
      repository.findOne.mockResolvedValue(null);

      await service.create(dto);

      expect(repository.withLockedContact).toHaveBeenCalledWith(
        'contact-1',
        expect.any(Function),
      );
      expect(repository.findOne).toHaveBeenCalledWith(
        { contactId: 'contact-1', label: 'Office' },
        undefined,
        manager,
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: 'contact-1', label: 'Office' }),
        manager,
      );
    });

    it('returns 409 without inserting when the label was taken meanwhile', async () => {
      repository.findOne.mockResolvedValue({
        deletedAt: null,
      } as ContactAddressEntity);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('upsertMany', () => {
    const home = {
      label: 'Home',
      city: 'Austin',
      state: 'Texas',
      country: 'USA',
      countryCode: 'USA',
      zipCode: '73301',
    };

    beforeEach(() => {
      repository.withLockedContact.mockImplementation((_, work) =>
        work(manager),
      );
      repository.findByLabelsForContact.mockResolvedValue([]);
      repository.build.mockImplementation((dto) => dto as ContactAddressEntity);
      repository.assign.mockImplementation((row, dto) => ({ ...row, ...dto }));
    });

    it('creates a Home address after locking the contact, reading in the lock', async () => {
      await service.upsertMany({ contactId: 'contact-1', addresses: [home] });

      expect(repository.withLockedContact).toHaveBeenCalledWith(
        'contact-1',
        expect.any(Function),
      );
      expect(repository.findByLabelsForContact).toHaveBeenCalledWith(
        'contact-1',
        ['Home'],
        manager,
      );
      expect(repository.saveMany).toHaveBeenCalledWith(
        [expect.objectContaining({ contactId: 'contact-1', label: 'Home' })],
        [],
        manager,
      );
      expect(
        repository.withLockedContact.mock.invocationCallOrder[0],
      ).toBeLessThan(
        repository.findByLabelsForContact.mock.invocationCallOrder[0],
      );
    });

    it('updates an existing Home address, reading it in the lock', async () => {
      const existing = {
        contactAddressId: 'address-1',
        contactId: 'contact-1',
        label: 'Home',
        city: 'Dallas',
      } as ContactAddressEntity;
      repository.findManyForContact.mockResolvedValue([existing]);
      repository.findByLabelsForContact.mockResolvedValue([existing]);

      await service.upsertMany({
        contactId: 'contact-1',
        addresses: [{ ...home, contactAddressId: 'address-1' }],
      });

      expect(repository.findManyForContact).toHaveBeenCalledWith(
        'contact-1',
        ['address-1'],
        manager,
      );
      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            contactAddressId: 'address-1',
            city: 'Austin',
          }),
        ],
        [],
        manager,
      );
    });

    it('rejects without reading the result when the write fails', async () => {
      repository.saveMany.mockRejectedValue(new Error('insert failed'));

      await expect(
        service.upsertMany({ contactId: 'contact-1', addresses: [home] }),
      ).rejects.toThrow('insert failed');
      expect(repository.findAllForContact).not.toHaveBeenCalled();
    });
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
