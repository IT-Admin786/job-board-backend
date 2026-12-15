import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FeatureEntity } from '@/subscription/features/entity';

@Module({
  imports: [TypeOrmModule.forFeature([FeatureEntity], 'postgres')],
})
export class FeaturesModule {}
