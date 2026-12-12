import { createMock } from '@golevelup/ts-jest';
import { EntityManager, In, Repository } from 'typeorm';

import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { MobileNumberRepository } from './mobile-numbers.repository';

describe('MobileNumberRepository', () => {
  describe('deleteMany', () => {
    const manager = createMock<EntityManager>();
    const transactionRepository = createMock<Repository<MobileNumberEntity>>();
    const repository = new MobileNumberRepository(
      createMock<Repository<MobileNumberEntity>>(),
    );

    beforeEach(() => {
      manager.getRepository.mockReturnValue(transactionRepository);
    });

    it("deletes only the owner's rows when an owner is given", async () => {
      await repository.deleteMany(['mobile-1'], manager, 'contact-a');

      // A row with the same id owned by another contact doesn't match, so it
      // stays active.
      expect(transactionRepository.softDelete).toHaveBeenCalledWith({
        mobileId: In(['mobile-1']),
        contactId: 'contact-a',
      });
    });

    it('deletes by id alone without an owner', async () => {
      await repository.deleteMany(['mobile-1'], manager);

      expect(transactionRepository.softDelete).toHaveBeenCalledWith({
        mobileId: In(['mobile-1']),
      });
    });
  });
});
