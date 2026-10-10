import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { StaffsModule } from '@/auth/staffs/staffs.module';
import { env } from '@/env';
import { AdminAuthController } from './controller';
import { AdminGuard } from './guard';
import { AdminAuthService } from './service';

@Module({
  imports: [
    StaffsModule,
    JwtModule.register({
      secret: env.ADMIN_JWT_SECRET,
      signOptions: { expiresIn: env.ADMIN_JWT_EXPIRES_IN },
    }),
  ],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminGuard],
  exports: [AdminGuard],
})
export class AdminAuthModule {}
