import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import databaseConfig from './config/database.config';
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
      load: [databaseConfig],
    }),

    // Database connection setup
    TypeOrmModule.forRootAsync({
      name: 'postgres',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.database'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: process.env.NODE_ENV === 'development',
        logging: process.env.NODE_ENV === 'development',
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
