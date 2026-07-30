import { Module } from '@nestjs/common';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';

@Module({
  imports: [ContactAddressesModule, ContactsModule, ContactEducationsModule],
})
export class AuthModule {}
