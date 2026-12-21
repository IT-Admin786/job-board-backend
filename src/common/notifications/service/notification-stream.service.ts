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
  NOTIFICATION_STREAM_QUIT_TIMEOUT_MS,
  NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS,
  NOTIFICATION_STREAM_SUBSCRIBER,
} from '@/shared/constants';

// The open streams of one owner on this process, and the first SUBSCRIBE of
// their channel.
type ChannelEntry = {
  subject: Subject<NotificationStreamMessage>;
  ready: Promise<void>;
};

// Fans notification events out to the owner's open streams, on every app
// process, through Redis pub/sub. Each process subscribes to an owner's
// channel only while that owner has a stream open on it, and shares the one
// subscription between all of the owner's tabs.
@Injectable()
export class NotificationStreamService implements OnModuleDestroy {
  // Redis channel -> the open streams of that owner on this process.
  private readonly channels = new Map<string, ChannelEntry>();
  private closing = false;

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
      let entry = this.channels.get(channel);

      if (entry === undefined) {
        const created: ChannelEntry = {
          subject: new Subject<NotificationStreamMessage>(),
          ready: Promise.resolve(),
        };
        this.channels.set(channel, created);
        created.ready = this.subscribeChannel(channel, created);
        entry = created;
      }

      const subscription = entry.subject.subscribe(subscriber);
      const shared = entry;

      return () => {
        subscription.unsubscribe();

        // The owner's last stream on this process closed.
        if (!shared.subject.observed && this.channels.get(channel) === shared) {
          this.channels.delete(channel);
          void this.redisCommand('unsubscribe', channel);
        }
      };
    });
  }

  // Settles once the first SUBSCRIBE of the owner's channel was answered
  // (successfully or not - it is retried in the background), so a stream
  // reads its initial state only once live events can reach it. Call after
  // subscribing to stream(owner). Never rejects.
  ready(owner: NotificationOwner): Promise<void> {
    return this.channels.get(this.channel(owner))?.ready ?? Promise.resolve();
  }

  async onModuleDestroy() {
    this.closing = true;
    await Promise.all([
      this.close(this.publisher),
      this.close(this.subscriber),
    ]);
  }

  // ====== Helper functions ======

  private channel(owner: NotificationOwner) {
    return owner.contactId !== undefined
      ? `${NOTIFICATION_STREAM_CHANNEL_PREFIX}:contact:${owner.contactId}:${owner.audience}`
      : `${NOTIFICATION_STREAM_CHANNEL_PREFIX}:staff:${owner.staffId}`;
  }

  private dispatch(channel: string, raw: string) {
    const entry = this.channels.get(channel);

    if (entry === undefined) {
      return;
    }

    try {
      entry.subject.next(JSON.parse(raw) as NotificationStreamMessage);
    } catch (error) {
      this.logger.warn({
        event: 'notification_stream_message_invalid',
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // A failed SUBSCRIBE is tried again while the entry still owns the
  // channel, i.e. while the owner still has a stream open on this process.
  // ioredis only re-subscribes channels whose SUBSCRIBE succeeded.
  private async subscribeChannel(channel: string, entry: ChannelEntry) {
    const subscribed = await this.redisCommand('subscribe', channel);

    if (!subscribed) {
      setTimeout(() => {
        if (!this.closing && this.channels.get(channel) === entry) {
          void this.subscribeChannel(channel, entry);
        }
      }, NOTIFICATION_STREAM_SUBSCRIBE_RETRY_MS).unref();
    }
  }

  // The subscriber queues commands while Redis is down and subscribes again
  // after a reconnect (ioredis autoResubscribe), so a failure here is rare.
  private async redisCommand(
    command: 'subscribe' | 'unsubscribe',
    channel: string,
  ): Promise<boolean> {
    try {
      await this.subscriber[command](channel);
      return true;
    } catch (error) {
      this.logger.warn({
        event: `notification_stream_${command}_failed`,
        reason: error instanceof Error ? error.message : String(error),
      });
      return false;
    }
  }

  // QUIT waits for Redis to answer; a Redis that doesn't is dropped after
  // NOTIFICATION_STREAM_QUIT_TIMEOUT_MS so shutdown never hangs on it.
  private async close(client: Redis) {
    let timer: NodeJS.Timeout | undefined;
    const timedOut = new Promise<false>((resolve) => {
      timer = setTimeout(
        () => resolve(false),
        NOTIFICATION_STREAM_QUIT_TIMEOUT_MS,
      );
    });

    try {
      const quit = await Promise.race([
        client.quit().then(() => true),
        timedOut,
      ]);

      if (!quit) {
        client.disconnect();
      }
    } catch {
      client.disconnect();
    } finally {
      clearTimeout(timer);
    }
  }
}
