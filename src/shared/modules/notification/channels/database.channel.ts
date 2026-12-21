import { Injectable } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';

import { NotificationsService } from '@/common/notifications/service';
import {
  NotificationAudienceEnum,
  NotificationEnum,
  type ContactNotificationAudience,
  type NotificationChannel,
  type NotificationChannelEnum,
  type NotificationJobData,
} from '@/shared/types';

// Saves an in-app notification to common.notifications.
@Injectable()
export class DatabaseChannel implements NotificationChannel<NotificationChannelEnum.DATABASE> {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(DatabaseChannel.name);
  }

  async send({
    type,
    recipient,
    message,
  }: NotificationJobData<NotificationChannelEnum.DATABASE>): Promise<void> {
    const contactId = recipient.contactId ?? null;
    const staffId = recipient.staffId ?? null;

    // The row belongs to exactly one account (CHK_NOTIFICATIONS_RECIPIENT).
    if (Boolean(contactId) === Boolean(staffId)) {
      throw new UnrecoverableError(
        'Recipient needs exactly one of contactId or staffId',
      );
    }

    // A contact's notification goes to the candidate or employer inbox the
    // sender chose; a staff member's always to the staff inbox
    // (CHK_NOTIFICATIONS_AUDIENCE).
    const audience =
      staffId !== null
        ? NotificationAudienceEnum.STAFF
        : (recipient.audience ?? this.legacyAudience(type));

    await this.notificationsService.create({
      type,
      contactId,
      staffId,
      audience,
      title: message.title,
      body: message.body ?? null,
      data: message.data ?? null,
    });
  }

  // Jobs queued before the audience column existed carry no audience. They
  // get the inbox the NotificationAudience1797638400000 migration gave the
  // rows saved before it. Every sender sets the audience now, so this can go
  // once no such job is left in the queue.
  private legacyAudience(type: NotificationEnum): ContactNotificationAudience {
    const audience =
      type === NotificationEnum.JOB_APPLICATION_RECEIVED
        ? NotificationAudienceEnum.EMPLOYER
        : NotificationAudienceEnum.CANDIDATE;

    this.logger.warn(
      { type, audience },
      'Contact notification job without an audience; using the legacy inbox',
    );

    return audience;
  }
}
