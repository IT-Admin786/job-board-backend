import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EntityManager } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  UpsertManyMobileNumbersDto,
  UpsertMobileNumberItemDto,
} from '@/auth/mobile-numbers/dto';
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
    // Every write runs in one transaction holding its contacts' locks.
    repository.transaction.mockImplementation(
      (work: (transactionManager: EntityManager) => Promise<unknown>) =>
        work(manager),
    );
    repository.lockContacts.mockImplementation((contactIds) =>
      Promise.resolve(
        contactIds.map((contactId) => ({ contactId }) as ContactEntity),
      ),
    );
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

    it('skips the used-number read when the caller already checked it', async () => {
      await service.createMany(
        { contactId: 'contact-1', mobiles: ['4155550101'], verified: false },
        manager,
        { syncPrimary: false, hasMobiles: false, checked: true },
      );

      expect(repository.existsMany).not.toHaveBeenCalled();
      expect(repository.createMany).toHaveBeenCalledTimes(1);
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
        { locked: false },
      );
    });

    it('deletes without a contact lookup or sync when syncPrimary is false', async () => {
      await service.deleteMany(['mobile-1'], manager, { syncPrimary: false });

      expect(repository.deleteMany).toHaveBeenCalledWith(
        ['mobile-1'],
        manager,
        undefined,
      );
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
      repository.findByIdForUpdate.mockImplementation(() =>
        repository.findById('mobile-1'),
      );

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
      repository.findByIdForUpdate.mockResolvedValue(mobileNumber);

      await service.setPrimary('mobile-1');

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-1'],
        manager,
      );
      expect(repository.lockContacts.mock.invocationCallOrder[0]).toBeLessThan(
        repository.findByIdForUpdate.mock.invocationCallOrder[0],
      );
      expect(repository.makePrimary).toHaveBeenCalledWith(
        mobileNumber,
        manager,
      );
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

    describe('contact checked again under its lock', () => {
      const expectNothingWritten = () => {
        expect(repository.findManyForContact).not.toHaveBeenCalled();
        expect(repository.saveMany).not.toHaveBeenCalled();
      };

      it('writes for an active contact', async () => {
        await upsert([{ mobile: '4155550102' }]);

        expect(repository.saveMany).toHaveBeenCalled();
      });

      it('rejects a contact already deleted, before locking', async () => {
        repository.contactExists.mockResolvedValue(false);

        await expect(upsert([{ mobile: '4155550102' }])).rejects.toBeInstanceOf(
          NotFoundException,
        );
        expect(repository.transaction).not.toHaveBeenCalled();
        expectNothingWritten();
      });

      it('rejects a contact deleted between the check and the lock', async () => {
        repository.lockContacts.mockResolvedValue([
          { contactId: 'contact-1', deletedAt: new Date() } as ContactEntity,
        ]);

        await expect(upsert([{ mobile: '4155550102' }])).rejects.toBeInstanceOf(
          NotFoundException,
        );
        expectNothingWritten();
      });

      it('matches an uppercase contactId to the lowercase locked row', async () => {
        const upper = 'AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE';
        const lower = upper.toLowerCase();
        repository.lockContacts.mockResolvedValue([
          { contactId: lower, deletedAt: null } as ContactEntity,
        ]);

        await service.upsertMany({
          contactId: upper,
          mobiles: [{ mobile: '4155550102' }],
        });

        expect(repository.lockContacts).toHaveBeenCalledWith([lower], manager);
        expect(repository.saveMany).toHaveBeenCalledWith(
          [expect.objectContaining({ contactId: lower })],
          manager,
        );
      });

      it('rejects a contact gone by the time it is locked', async () => {
        repository.lockContacts.mockResolvedValue([]);

        await expect(upsert([{ mobile: '4155550102' }])).rejects.toBeInstanceOf(
          NotFoundException,
        );
        expectNothingWritten();
      });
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
        manager,
      );
      expect(repository.build).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: 'contact-1',
          mobile: '4155550102',
        }),
      );
      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            contactId: 'contact-1',
            mobile: '4155550102',
          }),
        ],
        manager,
      );
    });

    it('updates the mobile number with an existing mobileId', async () => {
      repository.findManyForContact.mockResolvedValue([{ ...existing }]);

      await upsert([{ mobileId: 'mobile-1', mobile: '4155550199' }]);

      expect(repository.findManyForContact).toHaveBeenCalledWith(
        'contact-1',
        ['mobile-1'],
        manager,
      );
      expect(repository.build).not.toHaveBeenCalled();
      expect(repository.saveMany).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            mobileId: 'mobile-1',
            mobile: '4155550199',
          }),
        ],
        manager,
      );
    });

    it("rejects a mobileId that is not one of the contact's", async () => {
      await expect(
        upsert([{ mobileId: 'missing', mobile: '4155550199' }]),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(repository.saveMany).not.toHaveBeenCalled();
    });
  });

  // Every write to a contact's mobile numbers first locks the contact (as the
  // candidate profile update does), then re-checks ownership under the lock.
  describe('ownership and locking', () => {
    const mobileOf = (contactId: string, extra = {}) =>
      ({
        mobileId: 'mobile-1',
        contactId,
        mobile: '4155550101',
        verifiedAt: null,
        isPrimary: true,
        ...extra,
      }) as MobileNumberEntity;

    const callOrder = (mock: { mock: { invocationCallOrder: number[] } }) =>
      mock.mock.invocationCallOrder[0];

    describe('a contact soft-deleted while waiting for its lock', () => {
      const deletedUnderLock = (contactId: string) =>
        repository.lockContacts.mockImplementation((ids) =>
          Promise.resolve(
            ids.map(
              (id) =>
                ({
                  contactId: id,
                  deletedAt: id === contactId ? new Date() : null,
                }) as ContactEntity,
            ),
          ),
        );
      const expectNoMobileWrite = () => {
        expect(repository.create).not.toHaveBeenCalled();
        expect(repository.update).not.toHaveBeenCalled();
        expect(repository.restore).not.toHaveBeenCalled();
        expect(repository.syncPrimary).not.toHaveBeenCalled();
      };

      it('rejects creating a mobile for it', async () => {
        repository.exists.mockResolvedValue(false);
        deletedUnderLock('contact-a');

        await expect(
          service.create({
            contactId: 'contact-a',
            mobile: '4155550111',
            verified: false,
          }),
        ).rejects.toBeInstanceOf(NotFoundException);
        expectNoMobileWrite();
      });

      it('rejects moving a mobile to it', async () => {
        repository.findById.mockResolvedValue(mobileOf('contact-a'));
        deletedUnderLock('contact-b');

        await expect(
          service.update('mobile-1', { contactId: 'contact-b' }),
        ).rejects.toBeInstanceOf(NotFoundException);
        expectNoMobileWrite();
      });

      it('rejects restoring a mobile of it', async () => {
        repository.findById.mockResolvedValue(
          mobileOf('contact-a', { deletedAt: new Date() }),
        );
        deletedUnderLock('contact-a');

        await expect(service.restore('mobile-1')).rejects.toBeInstanceOf(
          NotFoundException,
        );
        expectNoMobileWrite();
      });

      it('restores a mobile of an active contact', async () => {
        const deleted = mobileOf('contact-a', { deletedAt: new Date() });
        repository.findById.mockResolvedValue(deleted);
        repository.findByIdForUpdate.mockResolvedValue(deleted);

        await service.restore('mobile-1');

        expect(repository.restore).toHaveBeenCalledWith(deleted, manager);
      });
    });

    it('locks both contacts before moving a mobile number, then syncs both primaries', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      repository.findByIdForUpdate.mockResolvedValue(mobileOf('contact-a'));

      await service.update('mobile-1', { contactId: 'contact-b' });

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-a', 'contact-b'],
        manager,
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.findByIdForUpdate),
      );
      expect(repository.update).toHaveBeenCalledWith(
        expect.objectContaining({ mobileId: 'mobile-1' }),
        expect.objectContaining({ contactId: 'contact-b', isPrimary: false }),
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-a', 'contact-b'],
        manager,
        { locked: true },
      );
      expect(callOrder(repository.update)).toBeLessThan(
        callOrder(repository.syncPrimary),
      );
    });

    it.each([
      ['lowercase', 'contact-b'],
      ['uppercase', 'CONTACT-B'],
    ])(
      'treats a %s target contact id as the same contact',
      async (_, requestedId) => {
        repository.findById.mockResolvedValue(mobileOf('contact-a'));
        repository.findByIdForUpdate.mockResolvedValue(mobileOf('contact-a'));

        await service.update('mobile-1', { contactId: requestedId });

        expect(repository.lockContacts).toHaveBeenCalledWith(
          ['contact-a', 'contact-b'],
          manager,
        );
        expect(repository.update).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ contactId: 'contact-b', isPrimary: false }),
          manager,
        );
      },
    );

    it('does not count an uppercase id of the same contact as a move', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      repository.findByIdForUpdate.mockResolvedValue(mobileOf('contact-a'));

      await service.update('mobile-1', { contactId: 'CONTACT-A' });

      expect(repository.update).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ contactId: 'contact-a', isPrimary: true }),
        manager,
      );
    });

    it('creates a mobile number under the contact lock', async () => {
      repository.exists.mockResolvedValue(false);
      repository.create.mockResolvedValue(mobileOf('contact-a'));
      repository.findById.mockResolvedValue(mobileOf('contact-a'));

      await service.create({
        contactId: 'CONTACT-A',
        mobile: '4155550101',
        verified: false,
      });

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ contactId: 'contact-a' }),
        manager,
      );
      expect(callOrder(repository.create)).toBeLessThan(
        callOrder(repository.syncPrimary),
      );
    });

    it('refuses to create a mobile number for a contact that does not exist', async () => {
      repository.exists.mockResolvedValue(false);
      repository.lockContacts.mockResolvedValue([]);

      await expect(
        service.create({
          contactId: 'missing',
          mobile: '4155550101',
          verified: false,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.syncPrimary).not.toHaveBeenCalled();
    });

    it("locks the imported mobiles' contacts before reading and inserting", async () => {
      repository.findContactIdsWithMobiles.mockResolvedValue(new Set());
      repository.insertManyIgnoringDuplicates.mockResolvedValue(
        new Set(['4155550101', '4155550201']),
      );

      await service.importMany(
        [
          { contactId: 'contact-b', mobile: '4155550201' },
          { contactId: 'contact-a', mobile: '4155550101' },
        ] as never,
        manager,
      );

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-b', 'contact-a'],
        manager,
      );
      expect(repository.findContactIdsWithMobiles).toHaveBeenCalledWith(
        ['contact-b', 'contact-a'],
        manager,
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.findContactIdsWithMobiles),
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.insertManyIgnoringDuplicates),
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-b', 'contact-a'],
        manager,
        { locked: true },
      );
    });

    it('locks nothing for an import without new mobile numbers', async () => {
      repository.insertManyIgnoringDuplicates.mockResolvedValue(new Set());

      await service.importMany([], manager);

      expect(repository.lockContacts).not.toHaveBeenCalled();
    });

    it('refuses a move whose mobile number changed contact before the locks were taken', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      // Moved to contact C by a request that committed in between.
      repository.findByIdForUpdate.mockResolvedValue(mobileOf('contact-c'));

      await expect(
        service.update('mobile-1', { contactId: 'contact-b' }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(repository.update).not.toHaveBeenCalled();
      expect(repository.syncPrimary).not.toHaveBeenCalled();
    });

    it('refuses a move to a contact that does not exist', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      repository.lockContacts.mockResolvedValue([
        { contactId: 'contact-a' } as ContactEntity,
      ]);

      await expect(
        service.update('mobile-1', { contactId: 'missing' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(repository.update).not.toHaveBeenCalled();
    });

    it('refuses to delete a mobile number moved to another contact meanwhile', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      repository.findByIdForUpdate.mockResolvedValue(mobileOf('contact-b'));

      await expect(service.delete('mobile-1')).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('reports a mobile number deleted before it was locked as not found', async () => {
      repository.findById.mockResolvedValue(mobileOf('contact-a'));
      repository.findByIdForUpdate.mockResolvedValue(null);

      await expect(service.delete('mobile-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('restores under the contact lock, after re-checking the owner', async () => {
      const deleted = mobileOf('contact-a', { deletedAt: new Date() });
      repository.findById.mockResolvedValue(deleted);
      repository.findByIdForUpdate.mockResolvedValue(deleted);

      await service.restore('mobile-1');

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
      );
      expect(repository.findByIdForUpdate).toHaveBeenCalledWith(
        'mobile-1',
        manager,
        true,
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.findByIdForUpdate),
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.restore),
      );
      expect(repository.restore).toHaveBeenCalledWith(deleted, manager);
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
        { locked: true },
      );
      expect(callOrder(repository.restore)).toBeLessThan(
        callOrder(repository.syncPrimary),
      );
    });

    it('refuses to restore a mobile number moved to another contact meanwhile', async () => {
      repository.findById.mockResolvedValue(
        mobileOf('contact-a', { deletedAt: new Date() }),
      );
      repository.findByIdForUpdate.mockResolvedValue(
        mobileOf('contact-b', { deletedAt: new Date() }),
      );

      await expect(service.restore('mobile-1')).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(repository.restore).not.toHaveBeenCalled();
    });

    it('reads, writes and syncs an upsert under the contact lock', async () => {
      repository.contactExists.mockResolvedValue(true);
      repository.findActiveByMobiles.mockResolvedValue([]);
      repository.findContactIdsWithMobiles.mockResolvedValue(new Set());
      repository.build.mockImplementation(
        (dto) => ({ ...dto }) as MobileNumberEntity,
      );

      await service.upsertMany({
        contactId: 'contact-a',
        mobiles: [{ mobile: '4155550102' }],
      });

      expect(repository.lockContacts).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
      );
      expect(repository.findContactIdsWithMobiles).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
      );
      expect(callOrder(repository.lockContacts)).toBeLessThan(
        callOrder(repository.findContactIdsWithMobiles),
      );
      expect(repository.saveMany).toHaveBeenCalledWith(
        [expect.objectContaining({ contactId: 'contact-a', isPrimary: true })],
        manager,
      );
      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
        { locked: true },
      );
      expect(callOrder(repository.saveMany)).toBeLessThan(
        callOrder(repository.syncPrimary),
      );
    });

    it("deletes only the given contact's rows when a contactId is given", async () => {
      await service.deleteMany(['mobile-1'], manager, {
        syncPrimary: false,
        contactId: 'contact-a',
      });

      expect(repository.deleteMany).toHaveBeenCalledWith(
        ['mobile-1'],
        manager,
        'contact-a',
      );
    });

    it("scopes a contact's bulk delete to that contact", async () => {
      repository.findManyForContact.mockResolvedValue([mobileOf('contact-a')]);

      await service.deleteManyForContact({
        contactId: 'contact-a',
        mobileIds: ['mobile-1'],
      });

      expect(repository.deleteMany).toHaveBeenCalledWith(
        ['mobile-1'],
        manager,
        'contact-a',
      );
    });

    it('skips the contact lock in syncPrimary when the caller holds it', async () => {
      await service.syncPrimary('contact-a', manager, { locked: true });

      expect(repository.syncPrimary).toHaveBeenCalledWith(
        ['contact-a'],
        manager,
        { locked: true },
      );
    });
  });

  describe('bulk upsert mobileId in request validation', () => {
    const errorsFor = async (item: Record<string, unknown>) => {
      const dto = plainToInstance(UpsertManyMobileNumbersDto, {
        contactId: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
        mobiles: [{ mobile: '4155550102', ...item }],
      });

      return validate(dto);
    };

    it.each([
      ['omitted', {}],
      ['null', { mobileId: null }],
      ['valid uuid', { mobileId: '550e8400-e29b-41d4-a716-446655440000' }],
    ])('accepts a %s mobileId', async (_, item) => {
      expect(await errorsFor(item)).toEqual([]);
    });

    it('rejects a mobileId that is not a uuid', async () => {
      const errors = await errorsFor({ mobileId: 'not-a-uuid' });

      // The error sits on the item's mobileId, nested under mobiles[0].
      expect(errors.map((error) => error.property)).toEqual(['mobiles']);
      const [item] = errors[0].children ?? [];
      const [mobileId] = item.children ?? [];
      expect(mobileId.property).toBe('mobileId');
      expect(mobileId.constraints).toHaveProperty('isUuid');
    });
  });
});
