import type {
  DatabaseNotificationMessage,
  MailNotificationMessage,
  NotificationChannelEnum,
  NotificationEnum,
  NotificationRecipient,
} from '@/shared/types';

// One class per kind of notification, kept next to the feature that sends
// it. via() picks the channels; each channel in it needs its to{Channel}()
// method. Messages must be plain JSON - they are rendered when the
// notification is sent and stored in the queue.
export abstract class Notification {
  abstract readonly type: NotificationEnum;

  abstract via(recipient: NotificationRecipient): NotificationChannelEnum[];

  toDatabase?(recipient: NotificationRecipient): DatabaseNotificationMessage;

  toMail?(recipient: NotificationRecipient): MailNotificationMessage;
}
