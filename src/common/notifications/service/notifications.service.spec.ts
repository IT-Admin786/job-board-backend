import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationRepository } from '@/common/notifications/repository';
import { NotificationTypeEnum } from '@/shared/types';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationRepository: DeepMocked<NotificationRepository>;

  const owner = { contactId: 'contact-1' };
  const notificationId = '0f6b4d6e-2f4a-4c1e-9b7d-3a2c1e0f9d8b';

  const unreadNotification: NotificationEntity = {
    ...createMock<NotificationEntity>(),
    notificationId,
    type: NotificationTypeEnum.JOB_APPLICATION_RECEIVED,
    contactId: 'contact-1',
    staffId: null,
    readAt: null,
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: NotificationRepository,
          useValue: createMock<NotificationRepository>(),
        },
      ],
    }).compile();

    service = module.get(NotificationsService);
    notificationRepository = module.get(NotificationRepository);
  });

  describe('findAll', () => {
    it("returns the owner's page of notifications with the total", async () => {
      notificationRepository.findAll.mockResolvedValue([
        [unreadNotification],
        1,
      ]);

      const result = await service.findAll(owner, { page: 1 });

      expect(notificationRepository.findAll).toHaveBeenCalledWith(owner, {
        page: 1,
      });
      expect(result).toEqual({ data: [unreadNotification], total: 1 });
    });
  });

  describe('findById', () => {
    it('throws NotFoundException for a notification the owner does not have', async () => {
      notificationRepository.findById.mockResolvedValue(null);

      await expect(service.findById(owner, notificationId)).rejects.toThrow(
        NotFoundException,
      );
      expect(notificationRepository.findById).toHaveBeenCalledWith(
        owner,
        notificationId,
      );
    });
  });

  describe('markAsRead', () => {
    it('marks an unread notification as read', async () => {
      const readNotification = {
        ...unreadNotification,
        readAt: new Date('2026-11-13T10:00:00.000Z'),
      };
      notificationRepository.findById.mockResolvedValue(unreadNotification);
      notificationRepository.markAsRead.mockResolvedValue(readNotification);

      const result = await service.markAsRead(owner, notificationId);

      expect(notificationRepository.markAsRead).toHaveBeenCalledWith(
        unreadNotification,
      );
      expect(result).toBe(readNotification);
    });

    it('keeps the first read time of an already read notification', async () => {
      const readNotification = {
        ...unreadNotification,
        readAt: new Date('2026-11-13T10:00:00.000Z'),
      };
      notificationRepository.findById.mockResolvedValue(readNotification);

      const result = await service.markAsRead(owner, notificationId);

      expect(notificationRepository.markAsRead).not.toHaveBeenCalled();
      expect(result).toBe(readNotification);
    });

    it("throws NotFoundException for another account's notification", async () => {
      notificationRepository.findById.mockResolvedValue(null);

      await expect(service.markAsRead(owner, notificationId)).rejects.toThrow(
        NotFoundException,
      );
      expect(notificationRepository.markAsRead).not.toHaveBeenCalled();
    });
  });

  describe('markAllAsRead', () => {
    it("marks only the owner's notifications as read", async () => {
      await service.markAllAsRead(owner);

      expect(notificationRepository.markAllAsRead).toHaveBeenCalledWith(owner);
    });
  });

  describe('delete', () => {
    it('soft deletes a notification of the owner', async () => {
      notificationRepository.findById.mockResolvedValue(unreadNotification);

      await service.delete(owner, notificationId);

      expect(notificationRepository.delete).toHaveBeenCalledWith(
        notificationId,
      );
    });

    it("throws NotFoundException for another account's notification", async () => {
      notificationRepository.findById.mockResolvedValue(null);

      await expect(service.delete(owner, notificationId)).rejects.toThrow(
        NotFoundException,
      );
      expect(notificationRepository.delete).not.toHaveBeenCalled();
    });
  });
});
