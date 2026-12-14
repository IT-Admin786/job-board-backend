import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from './mobile-numbers.repository';

describe('MobileNumberRepository', () => {
  // Fresh mocks per test, so no call from another test can satisfy an
  // assertion.
  let manager: DeepMocked<EntityManager>;
  let transactionRepository: DeepMocked<Repository<MobileNumberEntity>>;
  let repository: MobileNumberRepository;
  let module: TestingModule;

  beforeEach(async () => {
    manager = createMock<EntityManager>();
    transactionRepository = createMock<Repository<MobileNumberEntity>>();
    manager.getRepository.mockReturnValue(transactionRepository);

    module = await Test.createTestingModule({
      providers: [
        MobileNumberRepository,
        {
          provide: getRepositoryToken(MobileNumberEntity, 'postgres'),
          useValue: createMock<Repository<MobileNumberEntity>>(),
        },
      ],
    }).compile();

    repository = module.get(MobileNumberRepository);
  });

  afterEach(() => module.close());

  describe('deleteMany', () => {
    it("deletes only the owner's rows when an owner is given", async () => {
      await repository.deleteMany(['mobile-1'], manager, 'contact-a');

      // A row with the same id owned by another contact doesn't match, so it
      // stays active.
      expect(transactionRepository.softDelete).toHaveBeenCalledTimes(1);
      expect(transactionRepository.softDelete).toHaveBeenCalledWith({
        mobileId: In(['mobile-1']),
        contactId: 'contact-a',
      });
    });

    it('deletes by id alone without an owner', async () => {
      await repository.deleteMany(['mobile-1'], manager);

      expect(transactionRepository.softDelete).toHaveBeenCalledTimes(1);
      expect(transactionRepository.softDelete).toHaveBeenCalledWith({
        mobileId: In(['mobile-1']),
      });
    });
  });

  describe('syncPrimary', () => {
    const mobile = (mobileId: string, verified: boolean, isPrimary = false) =>
      ({
        mobileId,
        contactId: 'contact-a',
        verifiedAt: verified ? new Date('2026-01-01T00:00:00.000Z') : null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        isPrimary,
      }) as MobileNumberEntity;

    it('clears every other primary, soft-deleted ones included, then sets the picked one', async () => {
      transactionRepository.find.mockResolvedValue([
        mobile('old', false, true),
        mobile('picked', true),
      ]);

      await repository.syncPrimary(['contact-a'], manager, { locked: true });

      // update() doesn't filter out soft-deleted rows, so a deleted primary
      // is cleared too.
      expect(transactionRepository.update.mock.calls).toEqual([
        [
          {
            contactId: In(['contact-a']),
            isPrimary: true,
            mobileId: Not(In(['picked'])),
          },
          { isPrimary: false },
        ],
        [{ mobileId: In(['picked']), isPrimary: false }, { isPrimary: true }],
      ]);
      // The caller holds the contact's lock.
      expect(manager.find).not.toHaveBeenCalled();
    });

    it('only clears when a contact has no mobile left', async () => {
      transactionRepository.find.mockResolvedValue([]);

      await repository.syncPrimary(['contact-a'], manager);

      expect(manager.find).toHaveBeenCalledTimes(1);
      expect(transactionRepository.update.mock.calls).toEqual([
        [
          { contactId: In(['contact-a']), isPrimary: true },
          { isPrimary: false },
        ],
      ]);
    });
  });
});
