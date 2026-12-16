import { Module } from '@nestjs/common';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactCertificationsModule } from '@/auth/contact-certifications/contact-certifications.module';
import { ContactDocumentsModule } from '@/auth/contact-documents/contact-documents.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactMembershipHistoryModule } from '@/auth/contact-membership-history/contact-membership-history.module';
import { ContactPermissionsModule } from '@/auth/contact-permissions/contact-permissions.module';
import { ContactReferencesModule } from '@/auth/contact-references/contact-references.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { EmailsModule } from './emails/emails.module';
import { MobileNumbersModule } from './mobile-numbers/mobile-numbers.module';
import { OauthAccountsModule } from './oauth-accounts/oauth-accounts.module';
import { RolePermissionsModule } from './role-permissions/role-permissions.module';
import { RolesModule } from './roles/roles.module';
import { SessionsModule } from './sessions/sessions.module';
import { StaffRolesModule } from './staff-roles/staff-roles.module';
import { StaffsModule } from './staffs/staffs.module';
import { VerificationTokensModule } from './verification-tokens/verification-tokens.module';

@Module({
  imports: [
    ContactAddressesModule,
    ContactsModule,
    ContactEducationsModule,
    ContactPermissionsModule,
    ContactLanguagesModule,
    ContactMembershipHistoryModule,
    ContactCertificationsModule,
    ContactDocumentsModule,
    ContactReferencesModule,
    ContactEmploymentHistoriesModule,
    RolePermissionsModule,
    RolesModule,
    StaffRolesModule,
    StaffsModule,
    EmailsModule,
    MobileNumbersModule,
    OauthAccountsModule,
    SessionsModule,
    VerificationTokensModule,
  ],
})
export class AuthModule {}
