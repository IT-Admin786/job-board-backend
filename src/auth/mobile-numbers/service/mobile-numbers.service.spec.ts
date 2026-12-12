import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { UpsertMobileNumberItemDto } from '@/auth/mobile-numbers/dto';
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
    it('skips the mobile read when the caller says the contact has none', async () => {
      await service.createMany(
        { contactId: 'contact-1', mobiles: ['4155550101'], verified: false },
        manager,
        { syncPrimary: false, hasMobiles: false },
      );

      expect(repository.findContactIdsWithMobiles).not.toHaveBeenCalled();
      expect(repository.syncPrimary).not.toHaveBeenCalled();
      expect(repository.existsMany).toHaveBeenCalledWith(
        ['4155550101'],
        undefined,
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
        ],
        manager,
      );
    });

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

    it('deletes without a contact lookup or sync when syncPrimary is false', async () => {
      await service.deleteMany(['mobile-1'], manager, { syncPrimary: false });

      expect(repository.deleteMany).toHaveBeenCalledWith(['mobile-1'], manager);
      expect(repository.findContactIds).not.toHaveBeenCalled();
      expect(repository.syncPrimary).not.toHaveBeenCalled();
    });

    it("syncs the primary of the deleted mobiles' contacts by default", async () => {
      repository.findContactIds.mockResolvedValue(['contact-1']);

      await service.deleteMany(['mobile-1'], manager);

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
  describe('upsertMany', () => {
    const existing = {
      mobileId: 'mobile-1',
      contactId: 'contact-1',
      mobile: '4155550101',
      verifiedAt: null,
      isPrimary: true,
    } as MobileNumberEntity;

    const upsert = (mobiles: UpsertMobileNumberItemDto[]) =>
      service.upsertMany({ contactId: 'contact-1', mobiles });

    beforeEach(() => {
      repository.contactExists.mockResolvedValue(true);
      repository.findActiveByMobiles.mockResolvedValue([]);
      repository.findContactIdsWithMobiles.mockResolvedValue(
        new Set(['contact-1']),
      );
      repository.findManyForContact.mockResolvedValue([]);
      repository.build.mockImplementation(
        (dto) => ({ ...dto }) as MobileNumberEntity,
      );
    });

    it.each([
      ['omitted', {}],
      ['null', { mobileId: null }],
    ])('creates a new mobile number when mobileId is %s', async (_, id) => {
      await upsert([{ ...id, mobile: '4155550102' }]);

      expect(repository.findManyForContact).not.toHaveBeenCalled();
      expect(repository.findActiveByMobiles).toHaveBeenCalledWith(
        ['4155550102'],
        [],
      );
      expect(repository.build).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: 'contact-1',
          mobile: '4155550102',
        }),
      );
    });

    it('updates the mobile number with an existing mobileId', async () => {
      repository.findManyForContact.mockResolvedValue([{ ...existing }]);

      await upsert([{ mobileId: 'mobile-1', mobile: '4155550199' }]);

      expect(repository.findManyForContact).toHaveBeenCalledWith('contact-1', [
        'mobile-1',
      ]);
      expect(repository.build).not.toHaveBeenCalled();
      expect(repository.saveMany).toHaveBeenCalledWith([
        expect.objectContaining({ mobileId: 'mobile-1', mobile: '4155550199' }),
      ]);
    });

    it("rejects a mobileId that is not one of the contact's", async () => {
      await expect(
        upsert([{ mobileId: 'missing', mobile: '4155550199' }]),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(repository.saveMany).not.toHaveBeenCalled();
    });
  });
});
