import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { FeatureEntity } from '@/subscription/features/entity';
import { PlanEntity } from '@/subscription/plans/entity';

@Entity({ schema: 'subscription', name: 'plan_features' })
@Index('IDX_PLAN_FEATURES_DELETED_AT', ['deletedAt'])
@Index('IDX_PLAN_FEATURES_PLAN_ID', ['planId'])
@Index('IDX_PLAN_FEATURES_FEATURE_ID', ['featureId'])
export class PlanFeatureEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'plan_feature_id' })
  planFeatureId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({ name: 'feature_id', type: 'smallint' })
  featureId: number;

  @Column({ name: 'limit', type: 'integer', nullable: true })
  limit: number | null;

  // Relations

  @ManyToOne(() => PlanEntity, (plan) => plan.planFeatures, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'plan_id' })
  plan: PlanEntity;

  @ManyToOne(() => FeatureEntity, (feature) => feature.planFeatures, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'feature_id' })
  feature: FeatureEntity;
}
