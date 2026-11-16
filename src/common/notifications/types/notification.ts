import type { NotificationEntity } from '@/common/notifications/entity';

// The account an inbox belongs to - exactly one of the two.
export type NotificationOwner =
  | { contactId: string; staffId?: never }
  | { staffId: string; contactId?: never };

export type NotificationCreate = Pick<
  NotificationEntity,
  'type' | 'contactId' | 'staffId' | 'title' | 'body' | 'data'
>;
