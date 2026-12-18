import type { NotificationEntity } from '@/common/notifications/entity';
import type { NotificationStreamEventEnum } from '@/shared/types';

// The account an inbox belongs to - exactly one of the two.
export type NotificationOwner =
  | { contactId: string; staffId?: never }
  | { staffId: string; contactId?: never };

export type NotificationCreate = Pick<
  NotificationEntity,
  'type' | 'contactId' | 'staffId' | 'title' | 'body' | 'data'
>;

// Published to the owner's Redis channel and sent to their open streams. It
// travels as JSON, so the notification's dates arrive as ISO strings.
export type NotificationStreamMessage =
  | {
      event: NotificationStreamEventEnum.CREATED;
      data: NotificationEntity;
    }
  | {
      event: NotificationStreamEventEnum.UNREAD_COUNT;
      data: NotificationUnreadCount;
    };

// version is the database time the count was read at (microseconds since the
// epoch). Counts can arrive out of order when two changes happen at once, on
// any app process, so the frontend keeps the count with the highest version.
export type NotificationUnreadCount = { count: number; version: number };
