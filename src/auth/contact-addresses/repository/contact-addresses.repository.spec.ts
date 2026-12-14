import { createMock } from '@golevelup/ts-jest';
import { EntityManager, Repository } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactAddressRepository } from './contact-addresses.repository';

describe('ContactAddressRepository', () => {
  it("inserts an address with the caller's transaction manager", async () => {
    const manager = createMock<EntityManager>();
    const addresses = createMock<Repository<ContactAddressEntity>>();
    manager.getRepository.mockReturnValue(addresses);

    await new ContactAddressRepository(
      createMock<Repository<ContactAddressEntity>>(),
    ).create({ contactId: 'contact-1', label: 'Home' } as never, manager);

    expect(manager.getRepository).toHaveBeenCalledWith(ContactAddressEntity);
    expect(addresses.save).toHaveBeenCalled();
  });

  describe('withLockedContact', () => {
    const setup = () => {
      const manager = createMock<EntityManager>();
      const repository = createMock<Repository<ContactAddressEntity>>();
      (
        repository.manager.transaction as unknown as jest.Mock
      ).mockImplementation((work: (m: EntityManager) => Promise<unknown>) =>
        work(manager),
      );
      return { manager, repository: new ContactAddressRepository(repository) };
    };

    it('locks the contact, then runs the work with the same manager', async () => {
      const { manager, repository } = setup();
      const work = jest.fn((m: EntityManager) => {
        expect(m).toBe(manager);
        return Promise.resolve('done');
      });

      await expect(
        repository.withLockedContact('contact-1', work),
      ).resolves.toBe('done');
      expect(manager.findOne).toHaveBeenCalledWith(
        ContactEntity,
        expect.objectContaining({
          where: { contactId: 'contact-1' },
          lock: { mode: 'pessimistic_write' },
        }),
      );
      expect(manager.findOne.mock.invocationCallOrder[0]).toBeLessThan(
        work.mock.invocationCallOrder[0],
      );
    });

    it('rejects, rolling the transaction back, when the work fails', async () => {
      const { repository } = setup();

      await expect(
        repository.withLockedContact('contact-1', () =>
          Promise.reject(new Error('insert failed')),
        ),
      ).rejects.toThrow('insert failed');
    });
  });
});
