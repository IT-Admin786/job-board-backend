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

@Entity({ schema: 'subscription', name: 'contact_tokens' })
@Index('IDX_CONTACT_TOKENS_DELETED_AT', ['deletedAt'])
@Index('IDX_CONTACT_TOKENS_CONTACT_ID', ['contactId'])
@Index('IDX_CONTACT_TOKENS_FEATURE_ID', ['featureId'])
export class ContactTokenEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_token_id' })
  contactTokenId: string;

  @Column({ name: 'contact_id', type: 'uuid' })
  contactId: string;

  @Column({ name: 'feature_id', type: 'smallint' })
  featureId: number;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable: boolean;

  @Column({ name: 'credited_at', type: 'timestamp', default: () => 'now()' })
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
