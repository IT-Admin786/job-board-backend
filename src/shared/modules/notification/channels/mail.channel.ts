import { HttpException, Injectable } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

import { EmailService } from '@/shared/modules/email';
import type {
  NotificationChannel,
  NotificationChannelEnum,
  NotificationJobData,
} from '@/shared/types';

// Sends the notification's email template through EmailService, so the
// active mail driver and Do Not Disturb rules apply.
@Injectable()
export class MailChannel implements NotificationChannel<NotificationChannelEnum.MAIL> {
  constructor(private readonly emailService: EmailService) {}

  async send({
    recipient,
    message,
  }: NotificationJobData<NotificationChannelEnum.MAIL>): Promise<void> {
    if (!recipient.email) {
      throw new UnrecoverableError('Recipient has no email address');
    }

    try {
      await this.emailService.sendTemplate({
        category: message.category,
        template: message.template,
        variables: message.variables,
        to: [{ email: recipient.email, name: recipient.name }],
      });
    } catch (error) {
      // 4xx (template not found, Do Not Disturb) won't change on a retry.
      // The provider being down is a 503, which is retried.
      if (error instanceof HttpException && error.getStatus() < 500) {
        throw new UnrecoverableError(error.message);
      }

      throw error;
    }
  }
}
