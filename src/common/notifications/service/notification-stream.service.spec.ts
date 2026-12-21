import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import type Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';

import type {
  NotificationOwner,
  NotificationStreamMessage,
} from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_PUBLISHER,
  NOTIFICATION_STREAM_QUIT_TIMEOUT_MS,
  NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
  NOTIFICATION_STREAM_SUBSCRIBER,
} from '@/shared/constants';
import {
  NotificationAudienceEnum,
  NotificationStreamEventEnum,
} from '@/shared/types';
import { NotificationStreamService } from './notification-stream.service';

describe('NotificationStreamService', () => {
  let service: NotificationStreamService;
  let publisher: DeepMocked<Redis>;
  let subscriber: DeepMocked<Redis>;
  let logger: DeepMocked<PinoLogger>;
  // The handler the service registered for Redis "message" events.
  let deliver: (channel: string, raw: string) => void;

  // The candidate inbox of contact-1.
  const candidate: NotificationOwner = {
    contactId: 'contact-1',
    audience: NotificationAudienceEnum.CANDIDATE,
  };

  const countMessage: NotificationStreamMessage = {
    event: NotificationStreamEventEnum.UNREAD_COUNT,
    data: { count: 2, version: 1_781_000_000_000_001 },
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationStreamService,
        {
          provide: NOTIFICATION_STREAM_PUBLISHER,
          useValue: createMock<Redis>(),
        },
        {
          provide: NOTIFICATION_STREAM_SUBSCRIBER,
          useValue: createMock<Redis>(),
        },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    service = module.get(NotificationStreamService);
    publisher = module.get(NOTIFICATION_STREAM_PUBLISHER);
    subscriber = module.get(NOTIFICATION_STREAM_SUBSCRIBER);
    logger = module.get(PinoLogger);
    deliver = subscriber.on.mock.calls[0][1] as typeof deliver;
    subscriber.subscribe.mockResolvedValue(1);
    subscriber.unsubscribe.mockResolvedValue(0);
  });

  describe('publish', () => {
    it("publishes the message as JSON to the contact's channel", async () => {
      publisher.publish.mockResolvedValue(1);

      await service.publish(candidate, countMessage);

      expect(publisher.publish).toHaveBeenCalledWith(
        'notifications:contact:contact-1:candidate',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );
    });

    it("publishes to the staff member's channel", async () => {
      publisher.publish.mockResolvedValue(1);

      await service.publish({ staffId: 'staff-1' }, countMessage);

      expect(publisher.publish).toHaveBeenCalledWith(
        'notifications:staff:staff-1',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );
    });

    it('logs instead of throwing when Redis is down', async () => {
      publisher.publish.mockRejectedValue(
        new Error("Stream isn't writeable and enableOfflineQueue is false"),
      );

      await expect(
        service.publish(candidate, countMessage),
      ).resolves.toBeUndefined();
      expect(logger.warn).toHaveBeenCalledWith({
        event: 'notification_stream_publish_failed',
        streamEvent: NotificationStreamEventEnum.UNREAD_COUNT,
        reason: "Stream isn't writeable and enableOfflineQueue is false",
      });
    });
  });

  describe('stream', () => {
    it("subscribes to the owner's channel when the first stream opens", () => {
      service.stream(candidate).subscribe();

      expect(subscriber.subscribe).toHaveBeenCalledWith(
        'notifications:contact:contact-1:candidate',
      );
    });

    it("delivers a message on the owner's channel to the stream", () => {
      const received: NotificationStreamMessage[] = [];
      service.stream(candidate).subscribe((message) => received.push(message));

      deliver(
        'notifications:contact:contact-1:candidate',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );

      expect(received).toEqual([countMessage]);
    });

    it("does not deliver another owner's messages", () => {
      const received: NotificationStreamMessage[] = [];
      service.stream(candidate).subscribe((message) => received.push(message));

      deliver(
        'notifications:contact:contact-2:candidate',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );

      expect(received).toEqual([]);
    });

    it("does not deliver the same contact's employer messages to their candidate stream", () => {
      const received: NotificationStreamMessage[] = [];
      service.stream(candidate).subscribe((message) => received.push(message));

      deliver(
        'notifications:contact:contact-1:employer',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );

      expect(received).toEqual([]);
    });

    it("subscribes to the employer channel for the contact's employer stream", () => {
      service
        .stream({
          contactId: 'contact-1',
          audience: NotificationAudienceEnum.EMPLOYER,
        })
        .subscribe();

      expect(subscriber.subscribe).toHaveBeenCalledWith(
        'notifications:contact:contact-1:employer',
      );
    });

    it("shares one subscription between the owner's tabs and delivers to both", () => {
      const firstTab: NotificationStreamMessage[] = [];
      const secondTab: NotificationStreamMessage[] = [];
      service
        .stream({ staffId: 'staff-1' })
        .subscribe((message) => firstTab.push(message));
      service
        .stream({ staffId: 'staff-1' })
        .subscribe((message) => secondTab.push(message));

      deliver(
        'notifications:staff:staff-1',
        '{"event":"notification.unread_count","data":{"count":2,"version":1781000000000001}}',
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(1);
      expect(firstTab).toEqual([countMessage]);
      expect(secondTab).toEqual([countMessage]);
    });

    it("keeps the subscription while another of the owner's tabs is open", () => {
      const firstTab = service.stream(candidate).subscribe();
      service.stream(candidate).subscribe();

      firstTab.unsubscribe();

      expect(subscriber.unsubscribe).not.toHaveBeenCalled();
    });

    it("unsubscribes from the channel when the owner's last tab closes", () => {
      const firstTab = service.stream(candidate).subscribe();
      const secondTab = service.stream(candidate).subscribe();

      firstTab.unsubscribe();
      secondTab.unsubscribe();

      expect(subscriber.unsubscribe).toHaveBeenCalledWith(
        'notifications:contact:contact-1:candidate',
      );
    });

    it('subscribes again when the owner opens a stream after closing the last one', () => {
      service.stream(candidate).subscribe().unsubscribe();
      service.stream(candidate).subscribe();

      expect(subscriber.subscribe).toHaveBeenCalledTimes(2);
    });

    it('ignores a message that is not JSON', () => {
      const received: NotificationStreamMessage[] = [];
      service.stream(candidate).subscribe((message) => received.push(message));

      deliver('notifications:contact:contact-1:candidate', 'not json');

      expect(received).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'notification_stream_message_invalid',
        }),
      );
    });
  });

  describe('ready', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it("settles once Redis confirms the owner's subscription", async () => {
      let confirm: (count: number) => void = () => undefined;
      subscriber.subscribe.mockReturnValue(
        new Promise<number>((resolve) => {
          confirm = resolve;
        }),
      );
      let ready = false;

      service.stream(candidate).subscribe();
      void service.ready(candidate).then(() => {
        ready = true;
      });
      await Promise.resolve();

      expect(ready).toBe(false);

      confirm(1);
      await new Promise<void>((resolve) => {
        process.nextTick(resolve);
      });

      expect(ready).toBe(true);
    });

    it('settles even when the subscription fails', async () => {
      jest.useFakeTimers();
      subscriber.subscribe.mockRejectedValue(new Error('Connection is closed'));

      service.stream(candidate).subscribe();

      await expect(service.ready(candidate)).resolves.toBeUndefined();
    });

    it('settles right away for an owner without an open stream', async () => {
      await expect(
        service.ready({ staffId: 'staff-1' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('failed subscription', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('subscribes again while the owner still has a stream open', async () => {
      subscriber.subscribe.mockRejectedValueOnce(
        new Error('Connection is closed'),
      );

      service.stream(candidate).subscribe();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(2);
      expect(subscriber.subscribe).toHaveBeenLastCalledWith(
        'notifications:contact:contact-1:candidate',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'notification_stream_subscribe_failed',
        }),
      );
    });

    it('stops trying once the owner closes their last stream', async () => {
      subscriber.subscribe.mockRejectedValueOnce(
        new Error('Connection is closed'),
      );

      const subscription = service.stream(candidate).subscribe();
      await jest.advanceTimersByTimeAsync(0);
      subscription.unsubscribe();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(1);
    });

    it("doesn't retry for a stream the owner reopened, which subscribed itself", async () => {
      subscriber.subscribe.mockRejectedValueOnce(
        new Error('Connection is closed'),
      );

      const first = service.stream(candidate).subscribe();
      await jest.advanceTimersByTimeAsync(0);
      first.unsubscribe();
      service.stream(candidate).subscribe();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(2);
    });

    it('stops trying once the app shuts down', async () => {
      subscriber.subscribe.mockRejectedValueOnce(
        new Error('Connection is closed'),
      );
      publisher.quit.mockResolvedValue('OK');
      subscriber.quit.mockResolvedValue('OK');

      service.stream(candidate).subscribe();
      await jest.advanceTimersByTimeAsync(0);
      await service.onModuleDestroy();
      await jest.advanceTimersByTimeAsync(
        NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(1);
    });
  });

  describe('onModuleDestroy', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('closes both Redis connections', async () => {
      publisher.quit.mockResolvedValue('OK');
      subscriber.quit.mockResolvedValue('OK');

      await service.onModuleDestroy();

      expect(publisher.quit).toHaveBeenCalled();
      expect(subscriber.quit).toHaveBeenCalled();
      expect(publisher.disconnect).not.toHaveBeenCalled();
      expect(subscriber.disconnect).not.toHaveBeenCalled();
    });

    it("drops a connection whose Redis doesn't answer QUIT in time", async () => {
      jest.useFakeTimers();
      publisher.quit.mockResolvedValue('OK');
      subscriber.quit.mockReturnValue(new Promise<'OK'>(() => undefined));
      let closed = false;

      void service.onModuleDestroy().then(() => {
        closed = true;
      });
      await jest.advanceTimersByTimeAsync(NOTIFICATION_STREAM_QUIT_TIMEOUT_MS);

      expect(closed).toBe(true);
      expect(subscriber.disconnect).toHaveBeenCalled();
      expect(publisher.disconnect).not.toHaveBeenCalled();
    });

    it('drops a connection whose QUIT fails', async () => {
      publisher.quit.mockRejectedValue(new Error('Connection is closed'));
      subscriber.quit.mockResolvedValue('OK');

      await service.onModuleDestroy();

      expect(publisher.disconnect).toHaveBeenCalled();
    });
  });
});
