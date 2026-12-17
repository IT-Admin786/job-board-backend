import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { NotFoundException, type MessageEvent } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';
import { Subject } from 'rxjs';

import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationRepository } from '@/common/notifications/repository';
import type { NotificationStreamMessage } from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_HEARTBEAT_MS,
  NOTIFICATION_STREAM_MAX_LIFETIME_MS,
  NOTIFICATION_STREAM_RETRY_MS,
} from '@/shared/constants';
import { NotificationEnum, NotificationStreamEventEnum } from '@/shared/types';
import { NotificationStreamService } from './notification-stream.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationRepository: DeepMocked<NotificationRepository>;
  let notificationStream: DeepMocked<NotificationStreamService>;

  const owner = { contactId: 'contact-1' };
  const notificationId = '0f6b4d6e-2f4a-4c1e-9b7d-3a2c1e0f9d8b';

  const unreadNotification: NotificationEntity = {
    ...createMock<NotificationEntity>(),
    notificationId,
    type: NotificationEnum.JOB_APPLICATION_RECEIVED,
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
        {
          provide: NotificationStreamService,
          useValue: createMock<NotificationStreamService>(),
        },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    service = module.get(NotificationsService);
    notificationRepository = module.get(NotificationRepository);
    notificationStream = module.get(NotificationStreamService);
    notificationStream.publish.mockResolvedValue();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    const input = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      contactId: 'contact-1',
      staffId: null,
      title: 'New application received',
      body: 'Ann applied for Math Teacher.',
      data: { jobId: 'job-1' },
    };

    it("saves the notification and sends it with the new unread count to the owner's streams", async () => {
      notificationRepository.create.mockResolvedValue(unreadNotification);
      notificationRepository.countUnread.mockResolvedValue(4);

      const result = await service.create(input);

      expect(result).toBe(unreadNotification);
      expect(notificationStream.publish).toHaveBeenNthCalledWith(
        1,
        { contactId: 'contact-1' },
        {
          event: NotificationStreamEventEnum.CREATED,
          data: unreadNotification,
        },
      );
      expect(notificationStream.publish).toHaveBeenNthCalledWith(
        2,
        { contactId: 'contact-1' },
        {
          event: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 4 },
        },
      );
    });

    it("sends a staff member's notification to the staff streams", async () => {
      const staffNotification = {
        ...unreadNotification,
        contactId: null,
        staffId: 'staff-1',
      };
      notificationRepository.create.mockResolvedValue(staffNotification);
      notificationRepository.countUnread.mockResolvedValue(1);

      await service.create({ ...input, contactId: null, staffId: 'staff-1' });

      expect(notificationStream.publish).toHaveBeenNthCalledWith(
        1,
        { staffId: 'staff-1' },
        {
          event: NotificationStreamEventEnum.CREATED,
          data: staffNotification,
        },
      );
    });

    it('still returns the saved notification when the unread count cannot be read', async () => {
      notificationRepository.create.mockResolvedValue(unreadNotification);
      notificationRepository.countUnread.mockRejectedValue(
        new Error('database down'),
      );

      await expect(service.create(input)).resolves.toBe(unreadNotification);
      expect(notificationStream.publish).toHaveBeenCalledTimes(1);
    });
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

    it("sends the new unread count to the owner's streams", async () => {
      notificationRepository.findById.mockResolvedValue(unreadNotification);
      notificationRepository.markAsRead.mockResolvedValue({
        ...unreadNotification,
        readAt: new Date('2026-11-13T10:00:00.000Z'),
      });
      notificationRepository.countUnread.mockResolvedValue(2);

      await service.markAsRead(owner, notificationId);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 2 },
      });
    });

    it('keeps the first read time of an already read notification', async () => {
      const readNotification = {
        ...unreadNotification,
        readAt: new Date('2026-11-13T10:00:00.000Z'),
      };
      notificationRepository.findById.mockResolvedValue(readNotification);

      const result = await service.markAsRead(owner, notificationId);

      expect(notificationRepository.markAsRead).not.toHaveBeenCalled();
      expect(notificationStream.publish).not.toHaveBeenCalled();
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

    it("sends the new unread count to the owner's streams", async () => {
      notificationRepository.countUnread.mockResolvedValue(0);

      await service.markAllAsRead(owner);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 0 },
      });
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

    it('sends the new unread count after deleting an unread notification', async () => {
      notificationRepository.findById.mockResolvedValue(unreadNotification);
      notificationRepository.countUnread.mockResolvedValue(3);

      await service.delete(owner, notificationId);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 3 },
      });
    });

    it('sends nothing after deleting a read notification', async () => {
      notificationRepository.findById.mockResolvedValue({
        ...unreadNotification,
        readAt: new Date('2026-11-13T10:00:00.000Z'),
      });

      await service.delete(owner, notificationId);

      expect(notificationStream.publish).not.toHaveBeenCalled();
    });

    it("throws NotFoundException for another account's notification", async () => {
      notificationRepository.findById.mockResolvedValue(null);

      await expect(service.delete(owner, notificationId)).rejects.toThrow(
        NotFoundException,
      );
      expect(notificationRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('openStream', () => {
    let live: Subject<NotificationStreamMessage>;
    let events: MessageEvent[];
    let completed: boolean;

    beforeEach(() => {
      jest.useFakeTimers();
      live = new Subject<NotificationStreamMessage>();
      notificationStream.stream.mockReturnValue(live);
      events = [];
      completed = false;
    });

    const open = () =>
      service.openStream(owner).subscribe({
        next: (event) => events.push(event),
        complete: () => {
          completed = true;
        },
      });

    it('sends the unread count first, with the reconnect delay', async () => {
      notificationRepository.countUnread.mockResolvedValue(5);

      open();
      await jest.advanceTimersByTimeAsync(0);

      expect(notificationStream.stream).toHaveBeenCalledWith(owner);
      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 5 },
          retry: NOTIFICATION_STREAM_RETRY_MS,
        },
      ]);
    });

    it('forwards live events under their event name', async () => {
      notificationRepository.countUnread.mockResolvedValue(0);

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1 },
      });

      expect(events[1]).toEqual({
        type: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1 },
      });
    });

    it('still streams live events when the unread count cannot be read', async () => {
      notificationRepository.countUnread.mockRejectedValue(
        new Error('database down'),
      );

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1 },
      });

      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 1 },
        },
      ]);
      expect(completed).toBe(false);
    });

    it('sends a ping on every heartbeat', async () => {
      notificationRepository.countUnread.mockResolvedValue(0);

      open();
      await jest.advanceTimersByTimeAsync(NOTIFICATION_STREAM_HEARTBEAT_MS);

      expect(events[1]).toEqual({
        type: NotificationStreamEventEnum.PING,
        data: '',
      });
    });

    it('ends after its maximum lifetime and stops listening', async () => {
      notificationRepository.countUnread.mockResolvedValue(0);

      open();
      await jest.advanceTimersByTimeAsync(NOTIFICATION_STREAM_MAX_LIFETIME_MS);

      expect(completed).toBe(true);
      expect(live.observed).toBe(false);
    });
  });
});
