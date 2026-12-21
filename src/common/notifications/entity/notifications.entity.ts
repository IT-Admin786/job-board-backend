import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import {
  DateColumn,
  EnumColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import {
  NotificationAudienceEnum,
  NotificationEnum,
  type NotificationData,
} from '@/shared/types';

// In-app notifications. Written by DatabaseChannel (see
// src/shared/modules/notification), read through the inbox endpoints.
@Entity({ schema: 'common', name: 'notifications' })
@Index('IDX_NOTIFICATIONS_DELETED_AT', ['deletedAt'])
@Index('IDX_NOTIFICATIONS_CONTACT_ID_AUDIENCE_READ_AT', [
  'contactId',
  'audience',
  'readAt',
])
@Index('IDX_NOTIFICATIONS_STAFF_ID_READ_AT', ['staffId', 'readAt'])
// Belongs to exactly one account - a contact or a staff member.
@Check(
  'CHK_NOTIFICATIONS_RECIPIENT',
  `("contact_id" IS NOT NULL) <> ("staff_id" IS NOT NULL)`,
)
// A staff member's notification is in the staff inbox, a contact's in the
// candidate or employer one.
@Check(
  'CHK_NOTIFICATIONS_AUDIENCE',
  `("staff_id" IS NOT NULL) = ("audience" = 'staff')`,
)
export class NotificationEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'notification_id' })
  notificationId: string;

  @EnumColumn({ name: 'type', enum: NotificationEnum })
  type: NotificationEnum;

  @UuidColumn({ name: 'contact_id', nullable: true })
  contactId: string | null;

  @UuidColumn({ name: 'staff_id', nullable: true })
  staffId: string | null;

  // The inbox it shows in, set by the sender - see NotificationAudienceEnum.
  @EnumColumn({ name: 'audience', enum: NotificationAudienceEnum })
  audience: NotificationAudienceEnum;

  @StringColumn({ name: 'title' })
  title: string;

  @TextColumn({ name: 'body', nullable: true })
  body: string | null;

  // Ids/links the frontend needs to open the related record.
  @Column({ name: 'data', type: 'jsonb', nullable: true })
  data: NotificationData | null;

  @DateColumn({ name: 'read_at', nullable: true })
  readAt: Date | null;

  // Relations

  @ManyToOne(() => ContactEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity | null;

  @ManyToOne(() => StaffEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'staff_id' })
  staff: StaffEntity | null;
}
