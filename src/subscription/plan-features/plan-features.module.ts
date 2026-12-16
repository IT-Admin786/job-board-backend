import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PlanFeatureEntity } from '@/subscription/plan-features/entity';

@Module({
  imports: [TypeOrmModule.forFeature([PlanFeatureEntity], 'postgres')],
})
export class PlanFeaturesModule {}
