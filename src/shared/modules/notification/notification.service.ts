import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';

import { QueueNameEnum } from '@/shared/constants/queue';
import {
  NotificationChannelEnum,
  type NotificationJobData,
  type NotificationMessageMap,
  type NotificationRecipient,
} from '@/shared/types';
import { Notification } from './notification';

@Injectable()
export class NotificationService {
  constructor(
    @InjectQueue(QueueNameEnum.NOTIFICATION_QUEUE)
    private readonly queue: Queue<NotificationJobData>,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(NotificationService.name);
  }

  // Queues one job per recipient and channel; the processor delivers them.
  // Never throws: a notification that can't be queued is logged, so the
  // action that triggered it (e.g. applying for a job) still succeeds. True
  // when it was queued, for callers that depend on it.
  async send(
    recipients: NotificationRecipient | NotificationRecipient[],
    notification: Notification,
  ): Promise<boolean> {
    try {
      const jobs: { name: string; data: NotificationJobData }[] = [];

      for (const recipient of Array.isArray(recipients)
        ? recipients
        : [recipients]) {
        for (const data of this.buildJobs(recipient, notification)) {
          jobs.push({ name: data.type, data });
        }
      }

      if (jobs.length === 0) {
        return false;
      }

      await this.queue.addBulk(jobs);

      this.logger.info({
        event: 'notification_queued',
        type: notification.type,
        jobs: jobs.length,
      });

      return true;
    } catch (error) {
      this.logger.error({
        event: 'notification_enqueue_failed',
        type: notification.type,
        reason: error instanceof Error ? error.message : String(error),
      });

      return false;
    }
  }

  private buildJobs(
    recipient: NotificationRecipient,
    notification: Notification,
  ): NotificationJobData[] {
    return notification
      .via(recipient)
      .filter((channel) => this.canReceive(channel, recipient))
      .map((channel) => ({
        type: notification.type,
        channel,
        recipient,
        message: this.render(channel, recipient, notification),
      }));
  }

  // A guest candidate has no account for an in-app notification, and an
  // account may have no email address.
  private canReceive(
    channel: NotificationChannelEnum,
    recipient: NotificationRecipient,
  ) {
    switch (channel) {
      case NotificationChannelEnum.DATABASE:
        return this.hasAccount(recipient);
      case NotificationChannelEnum.MAIL:
        return Boolean(recipient.email);
    }
  }

  // An empty id counts as no account.
  private hasAccount(recipient: NotificationRecipient) {
    return Boolean(recipient.contactId) || Boolean(recipient.staffId);
  }

  private render(
    channel: NotificationChannelEnum,
    recipient: NotificationRecipient,
    notification: Notification,
  ): NotificationMessageMap[NotificationChannelEnum] {
    const renderers: {
      [TChannel in NotificationChannelEnum]:
        | ((
            recipient: NotificationRecipient,
          ) => NotificationMessageMap[TChannel])
        | undefined;
    } = {
      [NotificationChannelEnum.DATABASE]:
        notification.toDatabase?.bind(notification),
      [NotificationChannelEnum.MAIL]: notification.toMail?.bind(notification),
    };
    const renderer = renderers[channel];

    if (renderer === undefined) {
      throw new Error(
        `${notification.constructor.name} lists the "${channel}" channel but has no renderer for it`,
      );
    }

    return renderer(recipient);
  }
}
