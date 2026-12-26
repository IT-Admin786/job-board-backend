import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  BooleanColumn,
  DateColumn,
  EmailColumn,
  EnumColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { EmailTypeEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'emails' })
@Index('IDX_EMAILS_DELETED_AT', ['deletedAt'])
@Index('UQ_ACTIVE_EMAILS_EMAIL', ['email'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
// On LOWER(email), which TypeORM can't declare; created in a migration.
@Index('IDX_ACTIVE_EMAILS_LOWER_EMAIL', { synchronize: false })
// At most one primary per contact - see EmailRepository.syncPrimary().
@Index('UQ_ACTIVE_EMAILS_PRIMARY_CONTACT', ['contactId'], {
  unique: true,
  where: `"is_primary" AND "deleted_at" IS NULL`,
})
export class EmailEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'email_id' })
  emailId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @EmailColumn({ name: 'email' })
  email: string;

  @DateColumn({ name: 'verified_at', nullable: true })
  verifiedAt: Date | null;

  @EnumColumn({
    name: 'email_type',
    enum: EmailTypeEnum,
    default: EmailTypeEnum.UNKNOWN,
  })
  emailType: EmailTypeEnum;

  @BooleanColumn({ name: 'is_primary', default: false })
  isPrimary: boolean;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.emails, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
