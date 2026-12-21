import { Injectable } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { NotificationsService } from '@/common/notifications/service';
import {
  NotificationAudienceEnum,
  type NotificationChannel,
  type NotificationChannelEnum,
  type NotificationJobData,
} from '@/shared/types';

// Saves an in-app notification to common.notifications.
@Injectable()
export class DatabaseChannel implements NotificationChannel<NotificationChannelEnum.DATABASE> {
  constructor(private readonly notificationsService: NotificationsService) {}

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

    // A contact's notification goes to their candidate or employer inbox,
    // which only the sender knows; a staff member's always to the staff inbox
    // (CHK_NOTIFICATIONS_AUDIENCE).
    const audience =
      staffId !== null ? NotificationAudienceEnum.STAFF : recipient.audience;

    if (audience === undefined) {
      throw new UnrecoverableError(
        'A contact recipient needs an audience (candidate or employer)',
      );
    }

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
}
