import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type MailNotificationMessage,
} from '@/shared/types';

// To a contact or employer, with the one-time code that logs them in. Mail
// only.
export class LoginOtpNotification extends Notification {
  readonly type = NotificationEnum.LOGIN_OTP;

  constructor(private readonly otp: string) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.MAIL];
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.LOGIN_OTP,
      variables: { otp: this.otp },
    };
  }
}
