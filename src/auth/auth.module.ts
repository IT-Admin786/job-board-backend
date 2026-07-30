import { Module } from '@nestjs/common';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactPermissionsModule } from '@/auth/contact-permissions/contact-permissions.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactCertificationsModule } from './contact-certifications/contact-certifications.module';

@Module({
  imports: [
    ContactAddressesModule,
    ContactsModule,
    ContactEducationsModule,
    ContactPermissionsModule,
    ContactLanguagesModule,
    ContactCertificationsModule,
  ],
})
export class AuthModule {}
