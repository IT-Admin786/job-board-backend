import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsService } from './service/contacts.service';
import { ContactsController } from './controller/contacts.controller';
import { ContactEntity } from './entity/contacts.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ContactEntity], 'postgres')],
  controllers: [ContactsController],
  providers: [ContactsService],
  exports: [TypeOrmModule.forFeature([ContactEntity], 'postgres')],
})
export class ContactsModule {}
