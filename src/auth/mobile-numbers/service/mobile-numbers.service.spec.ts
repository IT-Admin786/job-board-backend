import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';
import { MobileNumbersService } from './mobile-numbers.service';

describe('MobileNumbersService', () => {
  let service: MobileNumbersService;
  let repository: DeepMocked<MobileNumberRepository>;
  const manager = createMock<EntityManager>();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileNumbersService,
        {
          provide: MobileNumberRepository,
          useValue: createMock<MobileNumberRepository>(),
        },
      ],
    }).compile();

    service = module.get<MobileNumbersService>(MobileNumbersService);
    repository = module.get(MobileNumberRepository);
    repository.existsMany.mockResolvedValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('primary mobile number', () => {
    it('marks the first mobile number of a contact without any as primary', async () => {
      repository.findContactIdsWithMobiles.mockResolvedValue(new Set());

      await service.createMany(
        {
          contactId: 'contact-1',
          mobiles: ['4155550101', '4155550102'],
          verified: false,
        },
        manager,
      );

      expect(repository.createMany).toHaveBeenCalledWith(
        [
          {
            contactId: 'contact-1',
            mobile: '4155550101',
            verifiedAt: null,
            isPrimary: true,
          },
          {
            contactId: 'contact-1',
            mobile: '4155550102',
            verifiedAt: null,
            isPrimary: false,
          },
        ],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
    });

    it('refuses to make an unverified mobile number primary', async () => {
      repository.findById.mockResolvedValue({
        mobileId: 'mobile-1',
        contactId: 'contact-1',
        mobile: '4155550101',
        verifiedAt: null,
        isPrimary: false,
      } as MobileNumberEntity);

      await expect(service.setPrimary('mobile-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.makePrimary).not.toHaveBeenCalled();
    });

    it('makes a verified mobile number primary', async () => {
      const mobileNumber = {
        mobileId: 'mobile-1',
        contactId: 'contact-1',
        mobile: '4155550101',
        verifiedAt: new Date('2026-10-01T00:00:00.000Z'),
        isPrimary: false,
      } as MobileNumberEntity;
      repository.findById.mockResolvedValue(mobileNumber);

      await service.setPrimary('mobile-1');

      expect(repository.makePrimary).toHaveBeenCalledWith(mobileNumber);
    });
  });

  describe('replaceForContact', () => {
    // Every repository call the replacement makes, in order.
    const callOrder = () =>
      [
        ...repository.deleteMany.mock.invocationCallOrder.map((n) => [
          n,
          'delete',
        ]),
        ...repository.createMany.mock.invocationCallOrder.map((n) => [
          n,
          'create',
        ]),
        ...repository.syncPrimary.mock.invocationCallOrder.map((n) => [
          n,
          'sync',
        ]),
      ]
        .sort(([a], [b]) => (a as number) - (b as number))
        .map(([, name]) => name);

    it('removes the given mobiles, then syncs the primary', async () => {
      await service.replaceForContact('contact-1', ['mobile-1'], [], manager);

      expect(repository.deleteMany).toHaveBeenCalledWith(['mobile-1'], manager);
      expect(repository.createMany).not.toHaveBeenCalled();
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
      expect(callOrder()).toEqual(['delete', 'sync']);
    });

    it('adds the new mobiles unverified, then syncs the primary', async () => {
      await service.replaceForContact('contact-1', [], ['4155550101'], manager);

      expect(repository.deleteMany).not.toHaveBeenCalled();
      expect(repository.createMany).toHaveBeenCalledWith(
        [
          {
            contactId: 'contact-1',
            mobile: '4155550101',
            verifiedAt: null,
            isPrimary: false,
          },
        ],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
      expect(callOrder()).toEqual(['create', 'sync']);
    });

    it('removes, adds and syncs the primary once, all with the manager', async () => {
      await service.replaceForContact(
        'contact-1',
        ['mobile-1'],
        ['4155550101'],
        manager,
      );

      expect(repository.deleteMany).toHaveBeenCalledWith(['mobile-1'], manager);
      expect(repository.createMany).toHaveBeenCalledWith(
        [expect.objectContaining({ mobile: '4155550101' })],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledTimes(1);
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
      expect(callOrder()).toEqual(['delete', 'create', 'sync']);
    });
  });
});
