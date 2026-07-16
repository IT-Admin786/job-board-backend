import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { SchoolModule } from './school/school.module';
import { JobModule } from './job/job.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { PaymentModule } from './payment/payment.module';

@Module({
  imports: [
    AuthModule,
    CommonModule,
    SchoolModule,
    JobModule,
    SubscriptionModule,
    PaymentModule,
  ],
})
export class AppModule {}
