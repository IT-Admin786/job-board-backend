import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { env } from './env';
import { GlobalModule } from './global/global.module';
import { JobModule } from './job/job.module';
import { PaymentModule } from './payment/payment.module';
import { SchoolModule } from './school/school.module';
import { SubscriptionModule } from './subscription/subscription.module';

@Module({
  imports: [
    // Env value setup
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Database connection setup
    TypeOrmModule.forRootAsync({
      name: 'postgres',
      inject: [ConfigService],
      useFactory: () => ({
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
    }),

    AuthModule,
    CommonModule,
    SchoolModule,
    JobModule,
    SubscriptionModule,
    PaymentModule,
    GlobalModule,
  ],
})
export class AppModule {}
