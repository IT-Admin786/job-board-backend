import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import type Redis from 'ioredis';
import { PinoLogger } from 'nestjs-pino';
import { Observable, Subject } from 'rxjs';

import type {
  NotificationOwner,
  NotificationStreamMessage,
} from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_CHANNEL_PREFIX,
  NOTIFICATION_STREAM_PUBLISHER,
  NOTIFICATION_STREAM_SUBSCRIBER,
} from '@/shared/constants';

// Fans notification events out to the owner's open streams, on every app
// process, through Redis pub/sub. Each process subscribes to an owner's
// channel only while that owner has a stream open on it, and shares the one
// subscription between all of the owner's tabs.
@Injectable()
export class NotificationStreamService implements OnModuleDestroy {
  // Redis channel -> the open streams of that owner on this process.
  private readonly channels = new Map<
    string,
    Subject<NotificationStreamMessage>
  >();

  constructor(
    @Inject(NOTIFICATION_STREAM_PUBLISHER)
    private readonly publisher: Redis,
    @Inject(NOTIFICATION_STREAM_SUBSCRIBER)
    private readonly subscriber: Redis,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationStreamService.name);
    this.subscriber.on('message', (channel: string, raw: string) =>
      this.dispatch(channel, raw),
    );
  }

  // Never throws: the inbox is the source of truth, so a lost live event
  // must not fail the change that caused it (a stream catches up through the
  // unread count it gets when it reconnects).
  async publish(
    owner: NotificationOwner,
    message: NotificationStreamMessage,
  ): Promise<void> {
    try {
      await this.publisher.publish(
        this.channel(owner),
        JSON.stringify(message),
      );
    } catch (error) {
      this.logger.warn({
        event: 'notification_stream_publish_failed',
        streamEvent: message.event,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // The owner's events from now on, until the subscriber unsubscribes.
  stream(owner: NotificationOwner): Observable<NotificationStreamMessage> {
    const channel = this.channel(owner);

    return new Observable<NotificationStreamMessage>((subscriber) => {
      let subject = this.channels.get(channel);

      if (subject === undefined) {
        subject = new Subject<NotificationStreamMessage>();
        this.channels.set(channel, subject);
        void this.redisCommand('subscribe', channel);
      }

      const subscription = subject.subscribe(subscriber);
      const shared = subject;

      return () => {
        subscription.unsubscribe();

        // The owner's last stream on this process closed.
        if (!shared.observed && this.channels.get(channel) === shared) {
          this.channels.delete(channel);
          void this.redisCommand('unsubscribe', channel);
        }
      };
    });
  }

  async onModuleDestroy() {
    await Promise.allSettled([this.publisher.quit(), this.subscriber.quit()]);
  }

  // ====== Helper functions ======

  private channel(owner: NotificationOwner) {
    return owner.contactId !== undefined
      ? `${NOTIFICATION_STREAM_CHANNEL_PREFIX}:contact:${owner.contactId}`
      : `${NOTIFICATION_STREAM_CHANNEL_PREFIX}:staff:${owner.staffId}`;
  }

  private dispatch(channel: string, raw: string) {
    const subject = this.channels.get(channel);

    if (subject === undefined) {
      return;
    }

    try {
      subject.next(JSON.parse(raw) as NotificationStreamMessage);
    } catch (error) {
      this.logger.warn({
        event: 'notification_stream_message_invalid',
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // The subscriber queues commands while Redis is down and subscribes again
  // after a reconnect (ioredis autoResubscribe), so a failure here is rare.
  private async redisCommand(
    command: 'subscribe' | 'unsubscribe',
    channel: string,
  ) {
    try {
      await this.subscriber[command](channel);
    } catch (error) {
      this.logger.warn({
        event: `notification_stream_${command}_failed`,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
