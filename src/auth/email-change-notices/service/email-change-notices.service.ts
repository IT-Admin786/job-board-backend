import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { EntityManager } from 'typeorm';

import { EmailChangeNoticeRepository } from '@/auth/email-change-notices/repository';
import {
  EMAIL_CHANGE_NOTICE_JOB,
  EMAIL_CHANGE_NOTICE_QUEUE,
  EMAIL_CHANGE_NOTICE_SWEEP_MS,
} from '@/shared/constants';
import { ContactEmailChangedNotification } from '@/shared/modules/authentication/notifications/contact-email-changed.notification';
import { NotificationService } from '@/shared/modules/notification/notification.service';

// Tells a replaced primary email about the change, through a table of pending
// notices (an outbox): the notice is recorded in the transaction that changes
// the email, so neither happens without the other. It is queued after the
// commit, and by a scheduled run when that fails, so a restart or Redis being
// down only delays it. Rarely, it can be sent twice.
@Injectable()
export class EmailChangeNoticesService implements OnModuleInit {
  private readonly logger = new Logger(EmailChangeNoticesService.name);

  constructor(
    private readonly repository: EmailChangeNoticeRepository,
    private readonly notificationService: NotificationService,
    @InjectQueue(EMAIL_CHANGE_NOTICE_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        EMAIL_CHANGE_NOTICE_JOB,
        { every: EMAIL_CHANGE_NOTICE_SWEEP_MS },
        { name: EMAIL_CHANGE_NOTICE_JOB },
      );
    } catch (error) {
      this.logger.error('Could not schedule email change notices', error);
    }
  }

  // In the transaction that replaced the email.
  async record(manager: EntityManager, contactId: string, email: string) {
    await this.repository.create(manager, contactId, email);
  }

  // Never throws: what isn't sent now is left for the scheduled run.
  async sendPending() {
    try {
      while (await this.sendNext()) {
        // keep going
      }
    } catch (error) {
      this.logger.error('Could not send email change notices', error);
    }
  }

  // False when nothing is pending, or it couldn't be queued.
  private sendNext() {
    return this.repository.transaction(async (manager) => {
      const notice = await this.repository.lockNext(manager);

      if (notice === null) {
        return false;
      }

      const isQueued = await this.notificationService.send(
        { contactId: notice.contactId, email: notice.email },
        new ContactEmailChangedNotification(),
      );

      if (isQueued) {
        await this.repository.delete(manager, notice.noticeId);
      }

      return isQueued;
    });
  }
}
