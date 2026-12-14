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
    // The contact's lock, then a separate read of the lists it replaces.
    const lockedRead = (current: ContactEntity | null) => {
      transactionManager.findOne.mockResolvedValue(
        current === null ? null : { ...current },
      );
      const query: Record<string, jest.Mock> = {};
      for (const method of ['select', 'where', 'leftJoinAndSelect']) {
        query[method] = jest.fn(() => query);
      }
      query.getOne = jest.fn(() => Promise.resolve(current));
      transactionManager.getRepository.mockReturnValue({
        createQueryBuilder: () => query,
      } as never);
      return query;
    };

    it('locks the contact, then reads its mobiles in a new statement', async () => {
      const query = lockedRead({ ...contact, mobiles: [] });

      await contactRepository.updateWithoutRefresh(
        contact,
        {},
        { mobiles: ['4155550199'] },
      );

      expect(transactionManager.findOne).toHaveBeenCalledWith(ContactEntity, {
        where: { contactId: 'contact-1' },
        lock: { mode: 'pessimistic_write' },
      });
      expect(query.leftJoinAndSelect).toHaveBeenCalledWith(
        'contact.mobiles',
        'mobile',
      );
      expect(
        transactionManager.findOne.mock.invocationCallOrder[0],
      ).toBeLessThan(query.getOne.mock.invocationCallOrder[0]);
    });

    it('reads no collection when none is replaced', async () => {
      const query = lockedRead(contact);

      await contactRepository.updateWithoutRefresh(contact, {
        firstName: 'Jo',
      });

      expect(query.getOne).not.toHaveBeenCalled();
    });

    it('replaces every mobile, an alternate one included, with the one sent', async () => {
      lockedRead({
        ...contact,
        mobiles: [
          { mobileId: 'primary', mobile: '4155550101' },
          { mobileId: 'alternate', mobile: '4155550102' },
        ] as MobileNumberEntity[],
      });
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
      lockedRead({
        ...contact,
        mobiles: [
          { mobileId: 'old', mobile: '4155550101' },
        ] as MobileNumberEntity[],
      });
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
      lockedRead(contact);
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
      lockedRead(contact);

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
      lockedRead(null);

      await expect(
        contactRepository.updateWithoutRefresh(contact, { firstName: 'Jo' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(transactionManager.update).not.toHaveBeenCalled();
    });
  });

  describe('setDeactivatedAt', () => {
    it('locks the contact, then writes only deactivatedAt', async () => {
      transactionManager.findOne.mockResolvedValue(contact);
      const at = new Date();

      await expect(
        contactRepository.setDeactivatedAt('contact-1', at),
      ).resolves.toBe(true);
      expect(transactionManager.findOne).toHaveBeenCalledWith(
        ContactEntity,
        expect.objectContaining({ lock: { mode: 'pessimistic_write' } }),
      );
      expect(transactionManager.update).toHaveBeenCalledWith(
        ContactEntity,
        { contactId: 'contact-1' },
        { deactivatedAt: at },
      );
      expect(transactionManager.save).not.toHaveBeenCalled();
    });

    it('writes nothing for a missing contact', async () => {
      transactionManager.findOne.mockResolvedValue(null);

      await expect(
        contactRepository.setDeactivatedAt('gone', null),
      ).resolves.toBe(false);
      expect(transactionManager.update).not.toHaveBeenCalled();
    });

    it('rejects, rolling back, when the write fails', async () => {
      transactionManager.findOne.mockResolvedValue(contact);
      transactionManager.update.mockRejectedValue(new Error('write failed'));

      await expect(
        contactRepository.setDeactivatedAt('contact-1', null),
      ).rejects.toThrow('write failed');
    });
  });

  describe('withLockedProfileUrl', () => {
    // A query builder whose chain returns itself.
    const lockedQuery = (entities: object[], raw: object[]) => {
      const query: Record<string, jest.Mock> = {};
      for (const method of [
        'withDeleted',
        'select',
        'addSelect',
        'where',
        'setLock',
      ]) {
        query[method] = jest.fn(() => query);
      }
      query.getRawAndEntities = jest.fn(() =>
        Promise.resolve({ entities, raw }),
      );
      transactionManager.getRepository.mockReturnValue({
        createQueryBuilder: () => query,
      } as never);
      return query;
    };

    it('reads the url and whether another contact uses the image in one locked query', async () => {
      const query = lockedQuery(
        [{ profileUrl: 'https://files/new.png' }],
        [{ used_elsewhere: true }],
      );
      const work = jest.fn(() => Promise.resolve());

      await contactRepository.withLockedProfileUrl(
        'contact-1',
        'https://files/old.png',
        work,
      );

      expect(query.withDeleted).toHaveBeenCalled();
      expect(query.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(query.getRawAndEntities).toHaveBeenCalledTimes(1);
      expect(query.where).toHaveBeenCalledWith('contact.contactId = :id', {
        id: 'contact-1',
        imageUrl: 'https://files/old.png',
      });
      expect(work).toHaveBeenCalledWith({
        profileUrl: 'https://files/new.png',
        usedElsewhere: true,
      });
    });

    it('gives null for a contact that does not exist', async () => {
      lockedQuery([], []);
      const work = jest.fn(() => Promise.resolve());

      await contactRepository.withLockedProfileUrl('gone', 'x', work);

      expect(work).toHaveBeenCalledWith(null);
    });
  });

  describe('findCandidateProfile', () => {
    // A query builder whose chain returns itself, resolving to the given rows.
    const builder = (one: unknown, many: unknown[] = []) => {
      const qb: Record<string, jest.Mock> = {};
      for (const method of [
        'leftJoinAndSelect',
        'addSelect',
        'where',
        'orderBy',
        'addOrderBy',
      ]) {
        qb[method] = jest.fn(() => qb);
      }
      qb.getOne = jest.fn(() => Promise.resolve(one));
      qb.getMany = jest.fn(() => Promise.resolve(many));
      return qb;
    };
    let repository: ReturnType<typeof createMock<Repository<ContactEntity>>>;

    beforeEach(() => {
      repository = createMock<Repository<ContactEntity>>();
      (
        repository.manager.transaction as unknown as jest.Mock
      ).mockImplementation(
        (_isolation: string, work: (manager: EntityManager) => unknown) =>
          work(transactionManager),
      );
      contactRepository = new ContactRepository(repository);
    });

    it('reads the contact and every collection in one REPEATABLE READ transaction', async () => {
      const contactQuery = builder({ contactId: 'contact-1' });
      transactionManager.getRepository.mockReturnValue({
        createQueryBuilder: () => contactQuery,
      } as never);
      const collectionQuery = builder(null, [{ id: 'row' }]);
      transactionManager.createQueryBuilder.mockReturnValue(
        collectionQuery as never,
      );

      const profile = await contactRepository.findCandidateProfile('contact-1');

      expect(repository.manager.transaction).toHaveBeenCalledWith(
        'REPEATABLE READ',
        expect.any(Function),
      );
      expect(transactionManager.getRepository).toHaveBeenCalledWith(
        ContactEntity,
      );
      // The seven collections, all through the transaction's manager.
      expect(transactionManager.createQueryBuilder).toHaveBeenCalledTimes(7);
      expect(repository.createQueryBuilder).not.toHaveBeenCalled();
      expect(Object.keys(profile ?? {}).sort()).toEqual(
        [
          'contactId',
          'addresses',
          'employmentHistories',
          'educations',
          'documents',
          'languages',
          'references',
          'certifications',
        ].sort(),
      );
    });

    it('returns empty collections as empty arrays', async () => {
      transactionManager.getRepository.mockReturnValue({
        createQueryBuilder: () => builder({ contactId: 'contact-1' }),
      } as never);
      transactionManager.createQueryBuilder.mockReturnValue(
        builder(null, []) as never,
      );

      const profile = await contactRepository.findCandidateProfile('contact-1');

      expect(profile?.addresses).toEqual([]);
      expect(profile?.certifications).toEqual([]);
    });

    it('returns null without reading collections for a missing contact', async () => {
      transactionManager.getRepository.mockReturnValue({
        createQueryBuilder: () => builder(null),
      } as never);

      await expect(
        contactRepository.findCandidateProfile('missing'),
      ).resolves.toBeNull();
      expect(transactionManager.createQueryBuilder).not.toHaveBeenCalled();
    });
  });
});
