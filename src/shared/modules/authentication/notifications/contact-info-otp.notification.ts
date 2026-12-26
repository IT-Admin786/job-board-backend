import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type MailNotificationMessage,
} from '@/shared/types';

// To the email a contact or employer is adding to their profile, with the
// one-time code that proves it is theirs.
export class ContactInfoOtpNotification extends Notification {
  readonly type = NotificationEnum.CONTACT_INFO_OTP;

  constructor(private readonly otp: string) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.MAIL];
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.CONTACT_INFO_OTP,
      variables: { otp: this.otp },
    };
  }
}
