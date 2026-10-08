import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { OauthAccountsModule } from '@/auth/oauth-accounts/oauth-accounts.module';
import { SessionsModule } from '@/auth/sessions/sessions.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { env } from '@/env';
import {
  IS_GOOGLE_OAUTH_ENABLED,
  IS_LINKEDIN_OAUTH_ENABLED,
} from '@/shared/constants';
import { ContactAuthController, StaffAuthController } from './controller';
import {
  ContactJwtAuthGuard,
  GoogleAuthGuard,
  LinkedinAuthGuard,
  StaffJwtAuthGuard,
} from './guard';
import { AuthService } from './service';
import {
  ContactJwtStrategy,
  GoogleStrategy,
  LinkedinStrategy,
  StaffJwtStrategy,
} from './strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: env.JWT_ACCESS_SECRET,
      signOptions: {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    }),
    StaffsModule,
    ContactsModule,
    SessionsModule,
    OauthAccountsModule,
  ],
  controllers: [StaffAuthController, ContactAuthController],
  providers: [
    AuthService,
    StaffJwtStrategy,
    ContactJwtStrategy,
    ...(IS_GOOGLE_OAUTH_ENABLED ? [GoogleStrategy] : []),
    ...(IS_LINKEDIN_OAUTH_ENABLED ? [LinkedinStrategy] : []),
    StaffJwtAuthGuard,
    ContactJwtAuthGuard,
    GoogleAuthGuard,
    LinkedinAuthGuard,
  ],
  exports: [AuthService],
})
export class AuthenticationModule {}
