import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactAddressesController } from './controller';
import { ContactAddressesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactAddressEntity], 'postgres'),
    ContactsModule,
  ],
  controllers: [ContactAddressesController],
  providers: [ContactAddressesService, ContactAddressRepository],
  exports: [ContactAddressesService],
})
export class ContactAddressesModule {}
