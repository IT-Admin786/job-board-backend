import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { NotFoundException, type MessageEvent } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';
import { Subject } from 'rxjs';

import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationRepository } from '@/common/notifications/repository';
import type {
  NotificationOwner,
  NotificationStreamMessage,
  NotificationUnreadCount,
} from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_HEARTBEAT_MS,
  NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
  NOTIFICATION_STREAM_MAX_LIFETIME_MS,
  NOTIFICATION_STREAM_RETRY_MS,
} from '@/shared/constants';
import {
  NotificationAudienceEnum,
  NotificationEnum,
  NotificationStreamEventEnum,
} from '@/shared/types';
import { NotificationStreamService } from './notification-stream.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationRepository: DeepMocked<NotificationRepository>;
  let notificationStream: DeepMocked<NotificationStreamService>;

  // The employer inbox of contact-1, where "application received" goes.
  const owner: NotificationOwner = {
    contactId: 'contact-1',
    audience: NotificationAudienceEnum.EMPLOYER,
  };
  // Database time of a count, in microseconds since the epoch.
  const version = 1_781_000_000_000_001;
  const notificationId = '0f6b4d6e-2f4a-4c1e-9b7d-3a2c1e0f9d8b';

  const unreadNotification: NotificationEntity = {
    ...createMock<NotificationEntity>(),
    notificationId,
    type: NotificationEnum.JOB_APPLICATION_RECEIVED,
    contactId: 'contact-1',
    staffId: null,
    audience: NotificationAudienceEnum.EMPLOYER,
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
      audience: NotificationAudienceEnum.EMPLOYER,
      title: 'New application received',
      body: 'Ann applied for Math Teacher.',
      data: { jobId: 'job-1' },
    };

    it("saves the notification and sends it with the new unread count to the owner's streams", async () => {
      notificationRepository.create.mockResolvedValue(unreadNotification);
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 4,
        version,
      });

      const result = await service.create(input);

      expect(result).toBe(unreadNotification);
      expect(notificationStream.publish).toHaveBeenNthCalledWith(1, owner, {
        event: NotificationStreamEventEnum.CREATED,
        data: unreadNotification,
      });
      expect(notificationStream.publish).toHaveBeenNthCalledWith(2, owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 4, version },
      });
    });

    it("sends a staff member's notification to the staff streams", async () => {
      const staffNotification = {
        ...unreadNotification,
        contactId: null,
        staffId: 'staff-1',
        audience: NotificationAudienceEnum.STAFF,
      };
      notificationRepository.create.mockResolvedValue(staffNotification);
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 1,
        version,
      });

      await service.create({
        ...input,
        contactId: null,
        staffId: 'staff-1',
        audience: NotificationAudienceEnum.STAFF,
      });

      expect(notificationStream.publish).toHaveBeenNthCalledWith(
        1,
        { staffId: 'staff-1' },
        {
          event: NotificationStreamEventEnum.CREATED,
          data: staffNotification,
        },
      );
    });

    it("sends a candidate notification to the contact's candidate streams", async () => {
      const candidateNotification = {
        ...unreadNotification,
        type: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
        audience: NotificationAudienceEnum.CANDIDATE,
      };
      notificationRepository.create.mockResolvedValue(candidateNotification);
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 1,
        version,
      });

      await service.create({
        ...input,
        type: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
        audience: NotificationAudienceEnum.CANDIDATE,
      });

      expect(notificationStream.publish).toHaveBeenNthCalledWith(
        1,
        {
          contactId: 'contact-1',
          audience: NotificationAudienceEnum.CANDIDATE,
        },
        {
          event: NotificationStreamEventEnum.CREATED,
          data: candidateNotification,
        },
      );
      expect(notificationRepository.countUnreadVersioned).toHaveBeenCalledWith({
        contactId: 'contact-1',
        audience: NotificationAudienceEnum.CANDIDATE,
      });
    });

    it('refuses a contact notification marked for the staff inbox', async () => {
      notificationRepository.create.mockResolvedValue({
        ...unreadNotification,
        audience: NotificationAudienceEnum.STAFF,
      });

      await expect(service.create(input)).rejects.toThrow(
        'Notification has no valid contact or staff owner',
      );
      expect(notificationStream.publish).not.toHaveBeenCalled();
    });

    it('still returns the saved notification when the unread count cannot be read', async () => {
      notificationRepository.create.mockResolvedValue(unreadNotification);
      notificationRepository.countUnreadVersioned.mockRejectedValue(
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
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 2,
        version,
      });

      await service.markAsRead(owner, notificationId);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 2, version },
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
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 0,
        version,
      });

      await service.markAllAsRead(owner);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 0, version },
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
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 3,
        version,
      });

      await service.delete(owner, notificationId);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 3, version },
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

  describe('deleteAll', () => {
    it("soft deletes all of the owner's notifications", async () => {
      await service.deleteAll(owner);

      expect(notificationRepository.deleteAll).toHaveBeenCalledWith(owner);
    });

    it("sends the new unread count to the owner's streams", async () => {
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 0,
        version,
      });

      await service.deleteAll(owner);

      expect(notificationStream.publish).toHaveBeenCalledWith(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 0, version },
      });
    });
  });

  describe('deleteRead', () => {
    it("soft deletes the owner's read notifications", async () => {
      await service.deleteRead(owner);

      expect(notificationRepository.deleteRead).toHaveBeenCalledWith(owner);
    });

    it('sends nothing, as the unread count is unchanged', async () => {
      await service.deleteRead(owner);

      expect(notificationStream.publish).not.toHaveBeenCalled();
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
      notificationStream.ready.mockResolvedValue();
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

    it('sends the unread count first, with its version and the reconnect delay', async () => {
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 5,
        version,
      });

      open();
      await jest.advanceTimersByTimeAsync(0);

      expect(notificationStream.stream).toHaveBeenCalledWith(owner);
      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 5, version },
          retry: NOTIFICATION_STREAM_RETRY_MS,
        },
      ]);
    });

    it('reads the unread count only once Redis delivers live events', async () => {
      let subscribed: () => void = () => undefined;
      notificationStream.ready.mockReturnValue(
        new Promise<void>((resolve) => {
          subscribed = resolve;
        }),
      );
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 5,
        version,
      });

      open();
      await jest.advanceTimersByTimeAsync(0);

      expect(notificationStream.ready).toHaveBeenCalledWith(owner);
      expect(
        notificationRepository.countUnreadVersioned,
      ).not.toHaveBeenCalled();

      subscribed();
      await jest.advanceTimersByTimeAsync(0);

      expect(notificationRepository.countUnreadVersioned).toHaveBeenCalledWith(
        owner,
      );
    });

    it('forwards live events under their event name', async () => {
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 0,
        version,
      });

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });

      expect(events[1]).toEqual({
        type: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });
    });

    it('holds a live count that arrives while the first count is read and sends it after', async () => {
      let counted: (value: NotificationUnreadCount) => void = () => undefined;
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>((resolve) => {
          counted = resolve;
        }),
      );

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });

      expect(events).toEqual([]);

      counted({ count: 0, version });
      await jest.advanceTimersByTimeAsync(0);

      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 0, version },
          retry: NOTIFICATION_STREAM_RETRY_MS,
        },
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 1, version: version + 1 },
        },
      ]);
    });

    it('sends the held live events when the first count cannot be read', async () => {
      let failCount: (error: Error) => void = () => undefined;
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>((_resolve, reject) => {
          failCount = reject;
        }),
      );

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version },
      });
      failCount(new Error('database down'));
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 2, version: version + 1 },
      });

      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 1, version },
        },
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 2, version: version + 1 },
        },
      ]);
      expect(completed).toBe(false);
    });

    it('sends the held live events without a count when the first count takes too long', async () => {
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>(() => undefined),
      );

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
      );

      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 1, version: version + 1 },
        },
      ]);

      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 2, version: version + 2 },
      });

      expect(events[1]).toEqual({
        type: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 2, version: version + 2 },
      });
    });

    it('drops a first count that arrives after the deadline', async () => {
      let counted: (value: NotificationUnreadCount) => void = () => undefined;
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>((resolve) => {
          counted = resolve;
        }),
      );

      open();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
      );
      counted({ count: 0, version });
      await jest.advanceTimersByTimeAsync(0);

      expect(events).toEqual([]);
    });

    it('waits for the first count when it arrives just before the deadline', async () => {
      let counted: (value: NotificationUnreadCount) => void = () => undefined;
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>((resolve) => {
          counted = resolve;
        }),
      );

      open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS - 1,
      );
      counted({ count: 0, version });
      await jest.advanceTimersByTimeAsync(1);

      expect(events).toEqual([
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 0, version },
          retry: NOTIFICATION_STREAM_RETRY_MS,
        },
        {
          type: NotificationStreamEventEnum.UNREAD_COUNT,
          data: { count: 1, version: version + 1 },
        },
      ]);
    });

    it('sends nothing and stops waiting once the tab closes before the first count', async () => {
      let counted: (value: NotificationUnreadCount) => void = () => undefined;
      notificationRepository.countUnreadVersioned.mockReturnValue(
        new Promise<NotificationUnreadCount>((resolve) => {
          counted = resolve;
        }),
      );

      const subscription = open();
      await jest.advanceTimersByTimeAsync(0);
      live.next({
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count: 1, version: version + 1 },
      });
      subscription.unsubscribe();
      counted({ count: 0, version });
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
      );

      expect(events).toEqual([]);
      expect(live.observed).toBe(false);
      expect(jest.getTimerCount()).toBe(0);
    });

    it("doesn't read the count when the tab closes while Redis is subscribing", async () => {
      let subscribed: () => void = () => undefined;
      notificationStream.ready.mockReturnValue(
        new Promise<void>((resolve) => {
          subscribed = resolve;
        }),
      );

      const subscription = open();
      await jest.advanceTimersByTimeAsync(0);
      subscription.unsubscribe();
      subscribed();
      await jest.advanceTimersByTimeAsync(0);

      expect(
        notificationRepository.countUnreadVersioned,
      ).not.toHaveBeenCalled();
    });

    it("doesn't read the count when Redis subscribes after the deadline", async () => {
      let subscribed: () => void = () => undefined;
      notificationStream.ready.mockReturnValue(
        new Promise<void>((resolve) => {
          subscribed = resolve;
        }),
      );

      open();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
      );
      subscribed();
      await jest.advanceTimersByTimeAsync(0);

      expect(
        notificationRepository.countUnreadVersioned,
      ).not.toHaveBeenCalled();
    });

    it('sends a ping on every heartbeat', async () => {
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 0,
        version,
      });

      open();
      await jest.advanceTimersByTimeAsync(NOTIFICATION_STREAM_HEARTBEAT_MS);

      expect(events[1]).toEqual({
        type: NotificationStreamEventEnum.PING,
        data: '',
      });
    });

    it('ends after its maximum lifetime and stops listening', async () => {
      notificationRepository.countUnreadVersioned.mockResolvedValue({
        count: 0,
        version,
      });

      open();
      await jest.advanceTimersByTimeAsync(NOTIFICATION_STREAM_MAX_LIFETIME_MS);

      expect(completed).toBe(true);
      expect(live.observed).toBe(false);
    });
  });
});
