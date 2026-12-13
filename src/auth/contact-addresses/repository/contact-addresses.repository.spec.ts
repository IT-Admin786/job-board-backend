import { createMock } from '@golevelup/ts-jest';
import { EntityManager, Repository } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactAddressRepository } from './contact-addresses.repository';

describe('ContactAddressRepository', () => {
  it('locks the contact before inserting an address', async () => {
    const manager = createMock<EntityManager>();
    const addresses = createMock<Repository<ContactAddressEntity>>();
    manager.getRepository.mockReturnValue(addresses);
    const repository = createMock<Repository<ContactAddressEntity>>();
    (repository.manager.transaction as unknown as jest.Mock).mockImplementation(
      (work: (m: EntityManager) => Promise<unknown>) => work(manager),
    );

    await new ContactAddressRepository(repository).create({
      contactId: 'contact-1',
      label: 'Home',
    } as never);

    expect(manager.findOne).toHaveBeenCalledWith(
      ContactEntity,
      expect.objectContaining({
        where: { contactId: 'contact-1' },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(manager.findOne.mock.invocationCallOrder[0]).toBeLessThan(
      addresses.save.mock.invocationCallOrder[0],
    );
  });
});
