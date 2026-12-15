import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { NameColumn, StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { FeatureTypeEnum } from '@/shared/types';
import { ContactTokenHistoryEntity } from '@/subscription/contact-token-history/entity';
import { ContactTokenEntity } from '@/subscription/contact-tokens/entity';
import { PlanFeatureEntity } from '@/subscription/plan-features/entity';

@Entity({ schema: 'subscription', name: 'features' })
@Index('IDX_FEATURES_DELETED_AT', ['deletedAt'])
export class FeatureEntity extends BaseEntity {
  @PrimaryGeneratedColumn('increment', { name: 'feature_id', type: 'smallint' })
  featureId: number;

  @NameColumn({ name: 'feature_name', length: 255 })
  featureName: string;

  @StringColumn({ name: 'feature_description', length: 500, nullable: true })
  featureDescription: string | null;

  @Column({ name: 'type', type: 'enum', enum: FeatureTypeEnum })
  type: FeatureTypeEnum;

  // Relations

  @OneToMany(() => PlanFeatureEntity, (planFeature) => planFeature.feature)
  planFeatures: PlanFeatureEntity[];

  @OneToMany(() => ContactTokenEntity, (contactToken) => contactToken.feature)
  contactTokens: ContactTokenEntity[];

  @OneToMany(
    () => ContactTokenHistoryEntity,
    (contactTokenHistory) => contactTokenHistory.feature,
  )
  contactTokenHistory: ContactTokenHistoryEntity[];
}
