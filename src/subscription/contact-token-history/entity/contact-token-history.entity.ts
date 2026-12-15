import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BaseEntity } from '@/shared/entity';
import { FeatureEntity } from '@/subscription/features/entity';

@Entity({ schema: 'subscription', name: 'contact_token_history' })
@Index('IDX_CONTACT_TOKEN_HISTORY_DELETED_AT', ['deletedAt'])
@Index('IDX_CONTACT_TOKEN_HISTORY_CONTACT_ID', ['contactId'])
@Index('IDX_CONTACT_TOKEN_HISTORY_FEATURE_ID', ['featureId'])
export class ContactTokenHistoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_token_history_id' })
  contactTokenHistoryId: string;

  @Column({ name: 'contact_id', type: 'uuid' })
  contactId: string;

  @Column({ name: 'feature_id', type: 'smallint' })
  featureId: number;

  @Column({ name: 'credited_at', type: 'timestamp' })
  creditedAt: Date;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'expired_at', type: 'timestamp', nullable: true })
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
