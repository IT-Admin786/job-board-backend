import {
  Injectable,
  NotFoundException,
  type MessageEvent,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import {
  catchError,
  defer,
  EMPTY,
  interval,
  map,
  merge,
  takeUntil,
  timer,
  type Observable,
} from 'rxjs';

import { FindNotificationDto } from '@/common/notifications/dto';
import { NotificationEntity } from '@/common/notifications/entity';
import { NotificationRepository } from '@/common/notifications/repository';
import {
  NotificationCreate,
  NotificationOwner,
} from '@/common/notifications/types';
import {
  NOTIFICATION_STREAM_HEARTBEAT_MS,
  NOTIFICATION_STREAM_MAX_LIFETIME_MS,
  NOTIFICATION_STREAM_RETRY_MS,
} from '@/shared/constants';
import { NotificationStreamEventEnum } from '@/shared/types';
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

  // The owner's live stream for GET /notifications/stream: the unread count
  // first, then every new notification and unread count change, with a ping
  // while idle. It ends after NOTIFICATION_STREAM_MAX_LIFETIME_MS and the
  // browser reconnects, which checks the login again. Never errors - Nest
  // would send the error's message to the browser.
  openStream(owner: NotificationOwner): Observable<MessageEvent> {
    const live = this.notificationStream.stream(owner).pipe(
      map((message): MessageEvent => ({
        type: message.event,
        data: message.data,
      })),
    );

    const unreadCount = defer(() => this.countUnread(owner)).pipe(
      map((count): MessageEvent => ({
        type: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count },
        retry: NOTIFICATION_STREAM_RETRY_MS,
      })),
      catchError((error: unknown) => {
        this.logFailure('notification_stream_unread_count_failed', error);
        return EMPTY;
      }),
    );

    const heartbeat = interval(NOTIFICATION_STREAM_HEARTBEAT_MS).pipe(
      map((): MessageEvent => ({
        type: NotificationStreamEventEnum.PING,
        data: '',
      })),
    );

    // live first, so it is subscribed before the count is read.
    return merge(live, unreadCount, heartbeat).pipe(
      takeUntil(timer(NOTIFICATION_STREAM_MAX_LIFETIME_MS)),
    );
  }

  // ====== Helper functions ======

  // CHK_NOTIFICATIONS_RECIPIENT: a notification has exactly one of the two.
  private ownerOf(notification: NotificationEntity): NotificationOwner {
    if (notification.contactId !== null) {
      return { contactId: notification.contactId };
    }

    if (notification.staffId !== null) {
      return { staffId: notification.staffId };
    }

    throw new Error('Notification has neither a contact nor a staff owner');
  }

  // Never throws: the change it follows has already been saved.
  private async publishUnreadCount(owner: NotificationOwner) {
    try {
      const count = await this.countUnread(owner);

      await this.notificationStream.publish(owner, {
        event: NotificationStreamEventEnum.UNREAD_COUNT,
        data: { count },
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
