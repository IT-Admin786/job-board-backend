import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { ContactReferenceRepository } from '@/auth/contact-references/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactReferencesController } from './controller';
import { ContactReferencesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactReferenceEntity], 'postgres'),
    ContactsModule,
  ],
  controllers: [ContactReferencesController],
  providers: [ContactReferencesService, ContactReferenceRepository],
  exports: [ContactReferencesService],
})
export class ContactReferencesModule {}
