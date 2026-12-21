import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmailsModule } from '@/auth/emails/emails.module';
import { MobileNumbersModule } from '@/auth/mobile-numbers/mobile-numbers.module';
import { ProfileImageCleanupsModule } from '@/auth/profile-image-cleanups/profile-image-cleanups.module';
import { RolesModule } from '@/auth/roles/roles.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import {
  CandidateProfileCandidateController,
  ContactsPublicController,
  EmployersPublicController,
} from './controller';
import { ContactsController } from './controller/contacts.controller';
import { ContactEntity } from './entity/contacts.entity';
import { ContactRepository } from './repository/contacts.repository';
import { ContactsService } from './service/contacts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactEntity], 'postgres'),
    RolesModule,
    EmailsModule,
    MobileNumbersModule,
    ProfileImageCleanupsModule,
    SchoolsModule,
  ],
  controllers: [
    ContactsController,
    EmployersPublicController,
    CandidateProfileCandidateController,
    ContactsPublicController,
  ],
  providers: [ContactsService, ContactRepository],
  exports: [ContactsService],
})
export class ContactsModule {}
