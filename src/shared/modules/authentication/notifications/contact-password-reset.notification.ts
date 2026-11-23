import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type MailNotificationMessage,
  type NotificationRecipient,
} from '@/shared/types';

// To a contact, with the link that resets their password. Mail only - the
// link must reach the inbox of the address the reset was requested for.
export class ContactPasswordResetNotification extends Notification {
  readonly type = NotificationEnum.CONTACT_PASSWORD_RESET;

  constructor(
    private readonly resetUrl: string,
    // How long the link stays valid, in minutes (from system config).
    private readonly expiresInMinutes: number,
  ) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.MAIL];
  }

  toMail(recipient: NotificationRecipient): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.CONTACT_PASSWORD_RESET,
      variables: {
        name: recipient.name ?? '',
        resetUrl: this.resetUrl,
        expiresInMinutes: this.expiresInMinutes,
      },
    };
  }
}
