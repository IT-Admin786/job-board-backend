import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { ContactLanguagesController } from './controller';
import { ContactLanguagesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactLanguageEntity], 'postgres'),
    ContactsModule,
    LanguagesModule,
  ],
  controllers: [ContactLanguagesController],
  providers: [ContactLanguagesService, ContactLanguageRepository],
  exports: [ContactLanguagesService],
})
export class ContactLanguagesModule {}
