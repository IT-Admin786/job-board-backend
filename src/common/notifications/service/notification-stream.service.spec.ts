import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import type Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';

import type { NotificationStreamMessage } from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_PUBLISHER,
  NOTIFICATION_STREAM_SUBSCRIBER,
} from '@/shared/constants';
import { NotificationStreamEventEnum } from '@/shared/types';
import { NotificationStreamService } from './notification-stream.service';

describe('NotificationStreamService', () => {
  let service: NotificationStreamService;
  let publisher: DeepMocked<Redis>;
  let subscriber: DeepMocked<Redis>;
  let logger: DeepMocked<PinoLogger>;
  // The handler the service registered for Redis "message" events.
  let deliver: (channel: string, raw: string) => void;

  const countMessage: NotificationStreamMessage = {
    event: NotificationStreamEventEnum.UNREAD_COUNT,
    data: { count: 2 },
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

      await service.publish({ contactId: 'contact-1' }, countMessage);

      expect(publisher.publish).toHaveBeenCalledWith(
        'notifications:contact:contact-1',
        '{"event":"notification.unread_count","data":{"count":2}}',
      );
    });

    it("publishes to the staff member's channel", async () => {
      publisher.publish.mockResolvedValue(1);

      await service.publish({ staffId: 'staff-1' }, countMessage);

      expect(publisher.publish).toHaveBeenCalledWith(
        'notifications:staff:staff-1',
        '{"event":"notification.unread_count","data":{"count":2}}',
      );
    });

    it('logs instead of throwing when Redis is down', async () => {
      publisher.publish.mockRejectedValue(
        new Error("Stream isn't writeable and enableOfflineQueue is false"),
      );

      await expect(
        service.publish({ contactId: 'contact-1' }, countMessage),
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
      service.stream({ contactId: 'contact-1' }).subscribe();

      expect(subscriber.subscribe).toHaveBeenCalledWith(
        'notifications:contact:contact-1',
      );
    });

    it("delivers a message on the owner's channel to the stream", () => {
      const received: NotificationStreamMessage[] = [];
      service
        .stream({ contactId: 'contact-1' })
        .subscribe((message) => received.push(message));

      deliver(
        'notifications:contact:contact-1',
        '{"event":"notification.unread_count","data":{"count":2}}',
      );

      expect(received).toEqual([countMessage]);
    });

    it("does not deliver another owner's messages", () => {
      const received: NotificationStreamMessage[] = [];
      service
        .stream({ contactId: 'contact-1' })
        .subscribe((message) => received.push(message));

      deliver(
        'notifications:contact:contact-2',
        '{"event":"notification.unread_count","data":{"count":2}}',
      );

      expect(received).toEqual([]);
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
        '{"event":"notification.unread_count","data":{"count":2}}',
      );

      expect(subscriber.subscribe).toHaveBeenCalledTimes(1);
      expect(firstTab).toEqual([countMessage]);
      expect(secondTab).toEqual([countMessage]);
    });

    it("keeps the subscription while another of the owner's tabs is open", () => {
      const firstTab = service.stream({ contactId: 'contact-1' }).subscribe();
      service.stream({ contactId: 'contact-1' }).subscribe();

      firstTab.unsubscribe();

      expect(subscriber.unsubscribe).not.toHaveBeenCalled();
    });

    it("unsubscribes from the channel when the owner's last tab closes", () => {
      const firstTab = service.stream({ contactId: 'contact-1' }).subscribe();
      const secondTab = service.stream({ contactId: 'contact-1' }).subscribe();

      firstTab.unsubscribe();
      secondTab.unsubscribe();

      expect(subscriber.unsubscribe).toHaveBeenCalledWith(
        'notifications:contact:contact-1',
      );
    });

    it('subscribes again when the owner opens a stream after closing the last one', () => {
      service.stream({ contactId: 'contact-1' }).subscribe().unsubscribe();
      service.stream({ contactId: 'contact-1' }).subscribe();

      expect(subscriber.subscribe).toHaveBeenCalledTimes(2);
    });

    it('ignores a message that is not JSON', () => {
      const received: NotificationStreamMessage[] = [];
      service
        .stream({ contactId: 'contact-1' })
        .subscribe((message) => received.push(message));

      deliver('notifications:contact:contact-1', 'not json');

      expect(received).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'notification_stream_message_invalid',
        }),
      );
    });
  });

  it('closes both Redis connections on shutdown', async () => {
    publisher.quit.mockResolvedValue('OK');
    subscriber.quit.mockResolvedValue('OK');

    await service.onModuleDestroy();

    expect(publisher.quit).toHaveBeenCalled();
    expect(subscriber.quit).toHaveBeenCalled();
  });
});
