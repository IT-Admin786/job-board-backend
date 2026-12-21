import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull, Not, type Repository, type SelectQueryBuilder } from 'typeorm';

import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationOwner } from '@/common/notifications/types';
import { NotificationAudienceEnum } from '@/shared/types';
import { NotificationRepository } from './notifications.repository';

describe('NotificationRepository', () => {
  let repository: NotificationRepository;
  let ormRepository: DeepMocked<Repository<NotificationEntity>>;
  let queryBuilder: DeepMocked<SelectQueryBuilder<NotificationEntity>>;

  // One contact with both inboxes, and a staff member.
  const candidate: NotificationOwner = {
    contactId: 'contact-1',
    audience: NotificationAudienceEnum.CANDIDATE,
  };
  const employer: NotificationOwner = {
    contactId: 'contact-1',
    audience: NotificationAudienceEnum.EMPLOYER,
  };
  const staff: NotificationOwner = { staffId: 'staff-1' };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationRepository,
        {
          provide: getRepositoryToken(NotificationEntity, 'postgres'),
          useValue: createMock<Repository<NotificationEntity>>(),
        },
      ],
    }).compile();

    repository = module.get(NotificationRepository);
    ormRepository = module.get(
      getRepositoryToken(NotificationEntity, 'postgres'),
    );

    queryBuilder = createMock<SelectQueryBuilder<NotificationEntity>>();
    queryBuilder.where.mockReturnValue(queryBuilder);
    queryBuilder.andWhere.mockReturnValue(queryBuilder);
    queryBuilder.select.mockReturnValue(queryBuilder);
    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.orderBy.mockReturnValue(queryBuilder);
    queryBuilder.skip.mockReturnValue(queryBuilder);
    queryBuilder.take.mockReturnValue(queryBuilder);
    queryBuilder.getManyAndCount.mockResolvedValue([[], 0]);
    queryBuilder.getOne.mockResolvedValue(null);
    queryBuilder.getRawOne.mockResolvedValue({ count: '2', version: '10' });
    ormRepository.createQueryBuilder.mockReturnValue(queryBuilder);
  });

  describe('query builder reads', () => {
    it("lists only the candidate inbox of the contact's notifications", async () => {
      await repository.findAll(candidate, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.contactId = :contactId',
        { contactId: 'contact-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'notification.audience = :audience',
        { audience: NotificationAudienceEnum.CANDIDATE },
      );
    });

    it('finds a notification only in the employer inbox of the same contact', async () => {
      await repository.findById(employer, 'notification-1');

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.contactId = :contactId',
        { contactId: 'contact-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'notification.audience = :audience',
        { audience: NotificationAudienceEnum.EMPLOYER },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'notification.notificationId = :notificationId',
        { notificationId: 'notification-1' },
      );
    });

    it('counts unread notifications of the employer inbox with a version', async () => {
      await expect(repository.countUnreadVersioned(employer)).resolves.toEqual({
        count: 2,
        version: 10,
      });

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.contactId = :contactId',
        { contactId: 'contact-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'notification.audience = :audience',
        { audience: NotificationAudienceEnum.EMPLOYER },
      );
    });

    it('counts all and unread notifications of the candidate inbox', async () => {
      queryBuilder.getRawOne.mockResolvedValue({ total: '12', unread: '3' });

      await expect(repository.countAll(candidate)).resolves.toEqual({
        total: 12,
        unread: 3,
      });

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.contactId = :contactId',
        { contactId: 'contact-1' },
      );
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'notification.audience = :audience',
        { audience: NotificationAudienceEnum.CANDIDATE },
      );
    });

    it("counts a staff member's notifications by staff id", async () => {
      queryBuilder.getRawOne.mockResolvedValue({ total: '0', unread: '0' });

      await expect(repository.countAll(staff)).resolves.toEqual({
        total: 0,
        unread: 0,
      });

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.staffId = :staffId',
        { staffId: 'staff-1' },
      );
    });

    it("lists a staff member's notifications by staff id without an audience filter", async () => {
      await repository.findAll(staff, {});

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'notification.staffId = :staffId',
        { staffId: 'staff-1' },
      );
      expect(queryBuilder.andWhere).not.toHaveBeenCalledWith(
        'notification.audience = :audience',
        expect.anything(),
      );
    });
  });

  describe('object based counts and bulk changes', () => {
    it('counts unread notifications of the candidate inbox', async () => {
      await repository.countUnread(candidate);

      expect(ormRepository.count).toHaveBeenCalledWith({
        where: {
          contactId: 'contact-1',
          audience: NotificationAudienceEnum.CANDIDATE,
          readAt: IsNull(),
        },
      });
    });

    it("counts a staff member's unread notifications by staff id", async () => {
      await repository.countUnread(staff);

      expect(ormRepository.count).toHaveBeenCalledWith({
        where: { staffId: 'staff-1', readAt: IsNull() },
      });
    });

    it('marks only the employer inbox as read', async () => {
      await repository.markAllAsRead(employer);

      expect(ormRepository.update).toHaveBeenCalledWith(
        {
          contactId: 'contact-1',
          audience: NotificationAudienceEnum.EMPLOYER,
          readAt: IsNull(),
        },
        { readAt: expect.any(Date) as Date },
      );
    });

    it('deletes only the candidate inbox', async () => {
      await repository.deleteAll(candidate);

      expect(ormRepository.softDelete).toHaveBeenCalledWith({
        contactId: 'contact-1',
        audience: NotificationAudienceEnum.CANDIDATE,
        deletedAt: IsNull(),
      });
    });

    it('deletes only the read notifications of the employer inbox', async () => {
      await repository.deleteRead(employer);

      expect(ormRepository.softDelete).toHaveBeenCalledWith({
        contactId: 'contact-1',
        audience: NotificationAudienceEnum.EMPLOYER,
        readAt: Not(IsNull()),
        deletedAt: IsNull(),
      });
    });

    it("deletes a staff member's notifications by staff id", async () => {
      await repository.deleteAll(staff);

      expect(ormRepository.softDelete).toHaveBeenCalledWith({
        staffId: 'staff-1',
        deletedAt: IsNull(),
      });
    });
  });
});
