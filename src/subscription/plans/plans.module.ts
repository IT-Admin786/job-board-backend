import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PlanEntity } from '@/subscription/plans/entity';

@Module({
  imports: [TypeOrmModule.forFeature([PlanEntity], 'postgres')],
})
export class PlansModule {}
