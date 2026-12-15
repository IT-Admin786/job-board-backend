import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactMembershipHistoryEntity } from '@/auth/contact-membership-history/entity';
import { DateColumn, NameColumn, TextColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { PlanFeatureEntity } from '@/subscription/plan-features/entity';

@Entity({ schema: 'subscription', name: 'plans' })
@Index('IDX_SUBSCRIPTION_PLANS_DELETED_AT', ['deletedAt'])
export class PlanEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'plan_id' })
  planId: string;

  @NameColumn({ name: 'name', length: 255 })
  name: string;

  @TextColumn({ name: 'description', nullable: true })
  description: string | null;

  @Column({ name: 'monthly_price', type: 'double precision' })
  monthlyPrice: number;

  @Column({ name: 'yearly_discount_percentage', type: 'integer', default: 0 })
  yearlyDiscountPercentage: number;

  @DateColumn({ name: 'deactivated_at', nullable: true })
  deactivatedAt: Date | null;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  // Relations

  @OneToMany(() => PlanFeatureEntity, (planFeature) => planFeature.plan)
  planFeatures: PlanFeatureEntity[];

  @OneToMany(
    () => ContactMembershipHistoryEntity,
    (membershipHistory) => membershipHistory.plan,
  )
  contactMembershipHistory: ContactMembershipHistoryEntity[];
}
