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
  EnumColumn,
  MobileColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { MobileTypeEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'mobile_numbers' })
@Index('UQ_ACTIVE_MOBILE_NUMBERS_MOBILE', ['mobile'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('IDX_MOBILE_NUMBERS_DELETED_AT', ['deletedAt'])
// At most one primary per contact - see MobileNumberRepository.syncPrimary().
@Index('UQ_ACTIVE_MOBILE_NUMBERS_PRIMARY_CONTACT', ['contactId'], {
  unique: true,
  where: `"is_primary" AND "deleted_at" IS NULL`,
})
export class MobileNumberEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'mobile_id' })
  mobileId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @MobileColumn({ name: 'mobile' })
  mobile: string;

  @DateColumn({ name: 'verified_at', nullable: true })
  verifiedAt: Date | null;

  @EnumColumn({
    name: 'mobile_type',
    enum: MobileTypeEnum,
    default: MobileTypeEnum.UNKNOWN,
  })
  mobileType: MobileTypeEnum;

  @BooleanColumn({ name: 'is_primary', default: false })
  isPrimary: boolean;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.mobiles, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
