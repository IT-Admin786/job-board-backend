import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RolesModule } from '@/auth/roles/roles.module';
import { ContactsController } from './controller/contacts.controller';
import { ContactEntity } from './entity/contacts.entity';
import { ContactRepository } from './repository/contacts.repository';
import { ContactsService } from './service/contacts.service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactEntity], 'postgres'), RolesModule],
  controllers: [ContactsController],
  providers: [ContactsService, ContactRepository],
  exports: [ContactsService],
})
export class ContactsModule {}
