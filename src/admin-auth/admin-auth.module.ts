import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { StaffsModule } from '@/auth/staffs/staffs.module';
import { env } from '@/env';
import { AdminAuthController } from './controller';
import { AdminCookieGuard, AdminGuard } from './guard';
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
  providers: [AdminAuthService, AdminGuard, AdminCookieGuard],
  // JwtModule and StaffsModule are re-exported because a guard used via
  // @AdminAuth()/@AdminCookieAuth() is instantiated in the importing
  // module, which then needs the guard's own dependencies.
  exports: [AdminGuard, AdminCookieGuard, JwtModule, StaffsModule],
})
export class AdminAuthModule {}
