import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type MailNotificationMessage,
} from '@/shared/types';

// To the previous primary email of a contact or employer, so the owner finds
// out if someone else changed it. The new address is left out: the previous
// one may not have been verified as theirs.
export class ContactEmailChangedNotification extends Notification {
  readonly type = NotificationEnum.CONTACT_EMAIL_CHANGED;

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.MAIL];
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.CONTACT_EMAIL_CHANGED,
    };
  }
}
