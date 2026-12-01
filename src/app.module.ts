import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from './auth/auth.module';
import { BlogModule } from './blog/blog.module';
import { CommonModule } from './common/common.module';
import { env } from './env';
import { GlobalModule } from './global/global.module';
import { JobModule } from './job/job.module';
import { PaymentModule } from './payment/payment.module';
import { SchoolModule } from './school/school.module';
import {
  EmailModule,
  FileUploadModule,
  HealthModule,
  MetricsModule,
  NotificationModule,
  QueueModule,
} from './shared/modules';
import { AuthenticationModule } from './shared/modules/authentication';
import { LoggingModule } from './shared/modules/logging/logging.module';
import { SubscriptionModule } from './subscription/subscription.module';

@Module({
  imports: [
    // Database connection setup
    TypeOrmModule.forRoot({
      name: 'postgres',
      type: 'postgres',
      host: env.DB_HOST,
      port: env.DB_PORT,
      username: env.DB_USERNAME,
      password: env.DB_PASSWORD,
      database: env.DB_DATABASE,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: false,
      logging: env.NODE_ENV === 'development',
    }),

    AuthenticationModule,
    AuthModule,
    CommonModule,
    SchoolModule,
    JobModule,
    SubscriptionModule,
    PaymentModule,
    GlobalModule,
    FileUploadModule,
    EmailModule,
    QueueModule,
    NotificationModule,
    BlogModule,
    LoggingModule,
    HealthModule,
    MetricsModule,
  ],
})
export class AppModule {}
