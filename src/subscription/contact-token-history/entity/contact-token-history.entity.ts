import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { DateColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { FeatureEntity } from '@/subscription/features/entity';

@Entity({ schema: 'subscription', name: 'contact_token_history' })
@Index('IDX_SUBSCRIPTION_CONTACT_TOKEN_HISTORY_DELETED_AT', ['deletedAt'])
@Index('IDX_CONTACT_TOKEN_HISTORY_CONTACT_ID', ['contactId'])
@Index('IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID', ['featureId'])
export class ContactTokenHistoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_token_history_id' })
  contactTokenHistoryId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @Column({ name: 'feature_id', type: 'smallint' })
  featureId: number;

  @DateColumn({ name: 'credited_at' })
  creditedAt: Date;

  @DateColumn({ name: 'used_at', nullable: true })
  usedAt: Date | null;

  @DateColumn({ name: 'expired_at', nullable: true })
  expiredAt: Date | null;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.contactTokenHistory, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => FeatureEntity, (feature) => feature.contactTokenHistory, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'feature_id' })
  feature: FeatureEntity;
}
