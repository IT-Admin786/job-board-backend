import { createMock } from '@golevelup/ts-jest';
import { NotFoundException } from '@nestjs/common';
import { EntityManager, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { ContactRepository } from './contacts.repository';

describe('ContactRepository', () => {
  const contact = { contactId: 'contact-1' } as ContactEntity;
  let transactionManager: ReturnType<typeof createMock<EntityManager>>;
  let contactRepository: ContactRepository;

  beforeEach(() => {
    transactionManager = createMock<EntityManager>();
    const repository = createMock<Repository<ContactEntity>>();
    (repository.manager.transaction as unknown as jest.Mock).mockImplementation(
      (work: (manager: EntityManager) => Promise<unknown>) =>
        work(transactionManager),
    );
    contactRepository = new ContactRepository(repository);
  });

  describe('updateWithoutRefresh', () => {
    it('replaces every mobile, an alternate one included, with the one sent', async () => {
      transactionManager.findOne.mockResolvedValue(contact);
      transactionManager.find.mockResolvedValue([
        { mobileId: 'primary', mobile: '4155550101' },
        { mobileId: 'alternate', mobile: '4155550102' },
      ] as MobileNumberEntity[]);
      const onRemoveEmailsAndMobiles = jest.fn();
      const onCreateEmailsAndMobiles = jest.fn();

      await contactRepository.updateWithoutRefresh(
        contact,
        {},
        { mobiles: ['4155550199'] },
        { onRemoveEmailsAndMobiles, onCreateEmailsAndMobiles },
      );

      expect(onRemoveEmailsAndMobiles).toHaveBeenCalledWith(
        transactionManager,
        { emailIds: [], mobileIds: ['primary', 'alternate'] },
      );
      expect(onCreateEmailsAndMobiles).toHaveBeenCalledWith(
        transactionManager,
        contact,
        { emails: [], mobiles: ['4155550199'] },
      );
    });

    it('starts adding mobiles only after the old ones are removed', async () => {
      transactionManager.findOne.mockResolvedValue(contact);
      transactionManager.find.mockResolvedValue([
        { mobileId: 'old', mobile: '4155550101' },
      ] as MobileNumberEntity[]);
      let finishRemoval!: () => void;
      const onRemoveEmailsAndMobiles = jest.fn(
        () => new Promise<void>((resolve) => (finishRemoval = resolve)),
      );
      const onCreateEmailsAndMobiles = jest.fn(() => Promise.resolve());

      const update = contactRepository.updateWithoutRefresh(
        contact,
        {},
        { mobiles: ['4155550199'] },
        { onRemoveEmailsAndMobiles, onCreateEmailsAndMobiles },
      );
      // Let the transaction run up to the pending removal.
      await new Promise((resolve) => setImmediate(resolve));

      expect(onRemoveEmailsAndMobiles).toHaveBeenCalledTimes(1);
      expect(onCreateEmailsAndMobiles).not.toHaveBeenCalled();

      finishRemoval();
      await update;

      expect(onCreateEmailsAndMobiles).toHaveBeenCalledTimes(1);
    });

    it('commits only after onUpdated resolves, passing it the transaction manager', async () => {
      transactionManager.findOne.mockResolvedValue(contact);
      let finishCallback!: () => void;
      const onUpdated = jest.fn(
        () => new Promise<void>((resolve) => (finishCallback = resolve)),
      );
      let settled = false;

      const update = contactRepository
        .updateWithoutRefresh(contact, { firstName: 'Jo' }, {}, { onUpdated })
        .then(() => (settled = true));
      await new Promise((resolve) => setImmediate(resolve));

      expect(onUpdated).toHaveBeenCalledWith(transactionManager, false);
      expect(settled).toBe(false);

      finishCallback();
      await update;
      expect(settled).toBe(true);
    });

    it('rejects the update when onUpdated rejects', async () => {
      transactionManager.findOne.mockResolvedValue(contact);

      await expect(
        contactRepository.updateWithoutRefresh(
          contact,
          { firstName: 'Jo' },
          {},
          { onUpdated: () => Promise.reject(new Error('location failed')) },
        ),
      ).rejects.toThrow('location failed');
    });

    it('rejects a contact deleted before it was locked', async () => {
      transactionManager.findOne.mockResolvedValue(null);

      await expect(
        contactRepository.updateWithoutRefresh(contact, { firstName: 'Jo' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(transactionManager.save).not.toHaveBeenCalled();
    });
  });
});
