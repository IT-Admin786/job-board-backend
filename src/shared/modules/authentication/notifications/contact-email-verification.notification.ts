import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type MailNotificationMessage,
  type NotificationRecipient,
} from '@/shared/types';

// To a contact, with the link that verifies the email it is sent to. Mail
// only - the link is for that address, not for the account.
export class ContactEmailVerificationNotification extends Notification {
  readonly type = NotificationEnum.CONTACT_EMAIL_VERIFICATION;

  constructor(
    private readonly verifyUrl: string,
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
      template: NotificationEnum.CONTACT_EMAIL_VERIFICATION,
      variables: {
        name: recipient.name ?? '',
        verifyUrl: this.verifyUrl,
        expiresInMinutes: this.expiresInMinutes,
      },
    };
  }
}
