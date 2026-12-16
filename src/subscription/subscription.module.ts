import { Module } from '@nestjs/common';

import { ContactTokenHistoryModule } from '@/subscription/contact-token-history/contact-token-history.module';
import { ContactTokensModule } from '@/subscription/contact-tokens/contact-tokens.module';
import { FeaturesModule } from '@/subscription/features/features.module';
import { PlanFeaturesModule } from '@/subscription/plan-features/plan-features.module';
import { PlansModule } from '@/subscription/plans/plans.module';

@Module({
  imports: [
    FeaturesModule,
    PlansModule,
    PlanFeaturesModule,
    ContactTokensModule,
    ContactTokenHistoryModule,
  ],
})
export class SubscriptionModule {}
