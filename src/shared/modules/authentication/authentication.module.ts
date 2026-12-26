import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { EmailChangeNoticesModule } from '@/auth/email-change-notices/email-change-notices.module';
import { EmailsModule } from '@/auth/emails/emails.module';
import { OauthAccountsModule } from '@/auth/oauth-accounts/oauth-accounts.module';
import { SessionsModule } from '@/auth/sessions/sessions.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { VerificationTokensModule } from '@/auth/verification-tokens/verification-tokens.module';
import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { env } from '@/env';
import {
  IS_EMPLOYER_GOOGLE_OAUTH_ENABLED,
  IS_EMPLOYER_LINKEDIN_OAUTH_ENABLED,
  IS_GOOGLE_OAUTH_ENABLED,
  IS_LINKEDIN_OAUTH_ENABLED,
} from '@/shared/constants';
import {
  ContactAuthController,
  ContactInfoController,
  EmployerAuthController,
  StaffAuthController,
} from './controller';
import {
  ContactJwtAuthGuard,
  EmployerGoogleAuthGuard,
  EmployerJwtAuthGuard,
  EmployerLinkedinAuthGuard,
  GoogleAuthGuard,
  LinkedinAuthGuard,
  StaffJwtAuthGuard,
} from './guard';
import { AuthService, ContactInfoService, OtpService } from './service';
import {
  ContactJwtStrategy,
  EmployerGoogleStrategy,
  EmployerJwtStrategy,
  EmployerLinkedinStrategy,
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
    VerificationTokensModule,
    EmailsModule,
    EmailChangeNoticesModule,
    SystemConfigsModule,
  ],
  controllers: [
    StaffAuthController,
    ContactAuthController,
    EmployerAuthController,
    ContactInfoController,
  ],
  providers: [
    AuthService,
    OtpService,
    ContactInfoService,
    StaffJwtStrategy,
    ContactJwtStrategy,
    EmployerJwtStrategy,
    ...(IS_GOOGLE_OAUTH_ENABLED ? [GoogleStrategy] : []),
    ...(IS_LINKEDIN_OAUTH_ENABLED ? [LinkedinStrategy] : []),
    ...(IS_EMPLOYER_GOOGLE_OAUTH_ENABLED ? [EmployerGoogleStrategy] : []),
    ...(IS_EMPLOYER_LINKEDIN_OAUTH_ENABLED ? [EmployerLinkedinStrategy] : []),
    StaffJwtAuthGuard,
    ContactJwtAuthGuard,
    EmployerJwtAuthGuard,
    GoogleAuthGuard,
    LinkedinAuthGuard,
    EmployerGoogleAuthGuard,
    EmployerLinkedinAuthGuard,
  ],
  exports: [AuthService],
})
export class AuthenticationModule {}
