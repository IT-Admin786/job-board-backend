import { createMock } from '@golevelup/ts-jest';
import { EntityManager, Repository, SelectQueryBuilder } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from './contact-employment-histories.repository';

describe('ContactEmploymentHistoryRepository', () => {
  const setup = () => {
    const manager = createMock<EntityManager>();
    const histories = createMock<Repository<ContactEmploymentHistoryEntity>>();
    const queryBuilder =
      createMock<SelectQueryBuilder<ContactEmploymentHistoryEntity>>();
    const repository = createMock<Repository<ContactEmploymentHistoryEntity>>();

    manager.getRepository.mockReturnValue(histories);
    histories.createQueryBuilder.mockReturnValue(queryBuilder);
    histories.merge.mockImplementation((entity, dto) =>
      Object.assign(entity, dto),
    );
    for (const method of ['addSelect', 'where', 'setLock'] as const) {
      queryBuilder[method].mockReturnValue(queryBuilder);
    }
    (repository.manager.transaction as unknown as jest.Mock).mockImplementation(
      (work: (m: EntityManager) => Promise<unknown>) => work(manager),
    );

    return {
      manager,
      histories,
      queryBuilder,
      repository: new ContactEmploymentHistoryRepository(repository),
    };
  };

  describe('withLockedEmploymentHistory', () => {
    it('loads the row with its version under a write lock, then runs the work', async () => {
      const { manager, queryBuilder, repository } = setup();
      const row = {
        contactEmploymentHistoryId: 'experience-1',
      } as ContactEmploymentHistoryEntity;
      queryBuilder.getOne.mockResolvedValue(row);
      const work = jest.fn().mockResolvedValue('done');

      await expect(
        repository.withLockedEmploymentHistory('experience-1', work),
      ).resolves.toBe('done');
      expect(queryBuilder.addSelect).toHaveBeenCalledWith(
        'contactEmploymentHistory.updatedAt',
      );
      expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(work).toHaveBeenCalledWith(row, manager);
    });

    it('hands the work null for a missing row', async () => {
      const { queryBuilder, repository } = setup();
      queryBuilder.getOne.mockResolvedValue(null);
      const work = jest.fn().mockResolvedValue(undefined);

      await repository.withLockedEmploymentHistory('missing', work);
      expect(work).toHaveBeenCalledWith(null, expect.anything());
    });
  });

  describe('update', () => {
    it('saves in the caller’s transaction without the loaded updatedAt', async () => {
      const { manager, histories, repository } = setup();
      const row = {
        contactEmploymentHistoryId: 'experience-1',
        title: 'Teacher',
        updatedAt: new Date('2025-02-02T10:00:00Z'),
      } as ContactEmploymentHistoryEntity;

      await repository.update(row, { title: 'Principal' }, manager);

      expect(manager.getRepository).toHaveBeenCalledWith(
        ContactEmploymentHistoryEntity,
      );
      // A loaded updatedAt would be written back and freeze the version.
      const [saved] = histories.save.mock.calls[0];
      expect(saved).not.toHaveProperty('updatedAt');
      expect(saved).toMatchObject({ title: 'Principal' });
    });
  });
});
