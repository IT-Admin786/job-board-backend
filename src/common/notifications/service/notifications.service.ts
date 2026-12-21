import {
  Injectable,
  NotFoundException,
  type MessageEvent,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { interval, map, merge, Observable, takeUntil, timer } from 'rxjs';

import { FindNotificationDto } from '@/common/notifications/dto';
import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationRepository } from '@/common/notifications/repository';
import {
  NotificationCreate,
  NotificationOwner,
} from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_HEARTBEAT_MS,
  NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS,
  NOTIFICATION_STREAM_MAX_LIFETIME_MS,
  NOTIFICATION_STREAM_RETRY_MS,
} from '@/shared/constants';
import {
  NotificationAudienceEnum,
  NotificationStreamEventEnum,
} from '@/shared/types';
import { NotificationStreamService } from './notification-stream.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationStream: NotificationStreamService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationsService.name);
  }

  async findAll(owner: NotificationOwner, dto: FindNotificationDto) {
    const [data, total] = await this.notificationRepository.findAll(owner, dto);
    return { data, total };
  }

  async countUnread(owner: NotificationOwner) {
    return this.notificationRepository.countUnread(owner);
  }

  async countAll(owner: NotificationOwner) {
    return this.notificationRepository.countAll(owner);
  }

  // Scoped to the owner, so another account's notification is a 404.
  async findById(owner: NotificationOwner, notificationId: string) {
    const notification = await this.notificationRepository.findById(
      owner,
      notificationId,
    );

    if (notification === null) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  // Used by the database notification channel. The owner's open tabs get the
  // notification and the new unread count right away.
  async create(data: NotificationCreate) {
    const notification = await this.notificationRepository.create(data);
    const owner = this.ownerOf(notification);

    await this.notificationStream.publish(owner, {
      event: NotificationStreamEventEnum.CREATED,
      data: notification,
    });
    await this.publishUnreadCount(owner);

    return notification;
  }

  async markAsRead(owner: NotificationOwner, notificationId: string) {
    const notification = await this.findById(owner, notificationId);

    if (notification.readAt !== null) {
      return notification;
    }

    const read = await this.notificationRepository.markAsRead(notification);
    await this.publishUnreadCount(owner);

    return read;
  }

  async markAllAsRead(owner: NotificationOwner) {
    await this.notificationRepository.markAllAsRead(owner);
    await this.publishUnreadCount(owner);
  }

  async delete(owner: NotificationOwner, notificationId: string) {
    const notification = await this.findById(owner, notificationId);
    const result = await this.notificationRepository.delete(notificationId);

    if (notification.readAt === null) {
      await this.publishUnreadCount(owner);
    }

    return result;
  }

  async deleteAll(owner: NotificationOwner) {
    await this.notificationRepository.deleteAll(owner);
    await this.publishUnreadCount(owner);
  }

  // Read notifications aren't in the unread count, so it doesn't change.
  async deleteRead(owner: NotificationOwner) {
    await this.notificationRepository.deleteRead(owner);
  }

  // The owner's live stream for GET /notifications/stream: the unread count
  // first, then every new notification and unread count change, with a ping
  // while idle. It ends after NOTIFICATION_STREAM_MAX_LIFETIME_MS and the
  // browser reconnects, which checks the login again. Never errors - Nest
  // would send the error's message to the browser.
  openStream(owner: NotificationOwner): Observable<MessageEvent> {
    const heartbeat = interval(NOTIFICATION_STREAM_HEARTBEAT_MS).pipe(
      map((): MessageEvent => ({
        type: NotificationStreamEventEnum.PING,
        data: '',
      })),
    );

    return merge(this.liveAfterUnreadCount(owner), heartbeat).pipe(
      takeUntil(timer(NOTIFICATION_STREAM_MAX_LIFETIME_MS)),
    );
  }

  // ====== Helper functions ======

  // CHK_NOTIFICATIONS_RECIPIENT: a notification has exactly one of the two,
  // and CHK_NOTIFICATIONS_AUDIENCE: only a staff one is in the staff inbox.
  private ownerOf(notification: NotificationEntity): NotificationOwner {
    if (
      notification.contactId !== null &&
      notification.audience !== NotificationAudienceEnum.STAFF
    ) {
      return {
        contactId: notification.contactId,
        audience: notification.audience,
      };
    }

    if (notification.staffId !== null) {
      return { staffId: notification.staffId };
    }

    throw new Error('Notification has no valid contact or staff owner');
  }

  // Listens to the owner's live events first, waits until Redis delivers
  // them, then reads the unread count. Live events that arrive meanwhile are
  // held back and sent after the count, so the count is always the first
  // event. If the count can't be read, or isn't read within
  // NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS, the held events are sent
  // without it and a count that arrives later is dropped.
  private liveAfterUnreadCount(
    owner: NotificationOwner,
  ): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      const held: MessageEvent[] = [];
      let counted = false;

      const release = (unreadCount: MessageEvent | null) => {
        if (counted) {
          return;
        }

        counted = true;
        clearTimeout(deadline);

        if (unreadCount !== null) {
          subscriber.next(unreadCount);
        }

        held.splice(0).forEach((event) => subscriber.next(event));
      };

      const deadline = setTimeout(() => {
        this.logFailure(
          'notification_stream_unread_count_timed_out',
          'The first unread count took too long',
        );
        release(null);
      }, NOTIFICATION_STREAM_INITIAL_COUNT_TIMEOUT_MS);

      const live = this.notificationStream.stream(owner).subscribe({
        next: (message) => {
          const event: MessageEvent = {
            type: message.event,
            data: message.data,
          };

          if (counted) {
            subscriber.next(event);
          } else {
            held.push(event);
          }
        },
        complete: () => subscriber.complete(),
      });

      void this.initialUnreadCount(owner, () => counted).then(release);

      return () => {
        counted = true;
        clearTimeout(deadline);
        held.length = 0;
        live.unsubscribe();
      };
    });
  }

  // Never rejects: a stream without its first count still gets live events.
  // abandoned() is true once the tab closed or the deadline passed; the
  // count is then not read at all.
  private async initialUnreadCount(
    owner: NotificationOwner,
    abandoned: () => boolean,
  ): Promise<MessageEvent | null> {
    try {
      await this.notificationStream.ready(owner);

      if (abandoned()) {
        return null;
      }

      const data =
        await this.notificationRepository.countUnreadVersioned(owner);

      return {
        type: NotificationStreamEventEnum.UNREAD_COUNT,
        data,
        retry: NOTIFICATION_STREAM_RETRY_MS,
      };
    } catch (error) {
      this.logFailure('notification_stream_unread_count_failed', error);
      return null;
    }
  }

  // Never throws: the change it follows has already been saved.
  private async publishUnreadCount(owner: NotificationOwner) {
    try {
      const data =
        await this.notificationRepository.countUnreadVersioned(owner);

      await this.notificationStream.publish(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data,
      });
    } catch (error) {
      this.logFailure('notification_stream_unread_count_failed', error);
    }
  }

  private logFailure(event: string, error: unknown) {
    this.logger.warn({
      event,
      reason: error instanceof Error ? error.message : String(error),
    });
  }
}
