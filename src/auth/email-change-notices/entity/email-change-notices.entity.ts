import { Entity, PrimaryGeneratedColumn } from 'typeorm';

import { StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

// A previous primary email still to be told that it was replaced (see
// EmailChangeNoticesService). Deleted once its notification is queued.
@Entity({ schema: 'auth', name: 'email_change_notices' })
export class EmailChangeNoticeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'notice_id',
    primaryKeyConstraintName: 'PK_EMAIL_CHANGE_NOTICES',
  })
  noticeId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  // The previous address.
  @StringColumn({ name: 'email' })
  email: string;
}
