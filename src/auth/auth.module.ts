import { Module } from '@nestjs/common';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';
import { ContactPermissionsModule } from '@/auth/contact-permissions/contact-permissions.module';

@Module({
  imports: [
    ContactAddressesModule,
    ContactsModule,
    ContactEducationsModule,
    ContactPermissionsModule,
  ],
})
export class AuthModule {}
