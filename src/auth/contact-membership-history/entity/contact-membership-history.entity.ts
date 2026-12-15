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
import { PlanEntity } from '@/subscription/plans/entity';

@Entity({ schema: 'auth', name: 'contact_membership_history' })
@Index('IDX_CONTACT_MEMBERSHIP_HISTORY_DELETED_AT', ['deletedAt'])
@Index('IDX_CONTACT_MEMBERSHIP_HISTORY_CONTACT_ID', ['contactId'])
@Index('IDX_CONTACT_MEMBERSHIP_HISTORY_PLAN_ID', ['planId'])
export class ContactMembershipHistoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_membership_history_id' })
  contactMembershipHistoryId: string;

  @Column({ name: 'contact_id', type: 'uuid' })
  contactId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({ name: 'started_at', type: 'timestamp' })
  startedAt: Date;

  @Column({ name: 'expired_at', type: 'timestamp', nullable: true })
  expiredAt: Date | null;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.membershipHistory, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => PlanEntity, (plan) => plan.contactMembershipHistory, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'plan_id' })
  plan: PlanEntity;
}
