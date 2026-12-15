import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BooleanColumn, DateColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { FeatureEntity } from '@/subscription/features/entity';

@Entity({ schema: 'subscription', name: 'contact_tokens' })
@Index('IDX_SUBSCRIPTION_CONTACT_TOKENS_DELETED_AT', ['deletedAt'])
@Index('IDX_CONTACT_TOKENS_CONTACT_ID', ['contactId'])
@Index('IDX_CONTACT_TOKENS_FEATURE_ID', ['featureId'])
export class ContactTokenEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_token_id' })
  contactTokenId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @Column({ name: 'feature_id', type: 'smallint' })
  featureId: number;

  @BooleanColumn({ name: 'is_available', default: true })
  isAvailable: boolean;

  @DateColumn({ name: 'credited_at', default: () => 'now()' })
  creditedAt: Date;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.contactTokens, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => FeatureEntity, (feature) => feature.contactTokens, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'feature_id' })
  feature: FeatureEntity;
}
