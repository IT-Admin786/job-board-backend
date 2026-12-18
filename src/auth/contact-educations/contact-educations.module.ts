import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEducationRepository } from '@/auth/contact-educations/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { SchoolTypesModule } from '@/common/school-types/school-types.module';
import {
  ContactEducationsCandidateController,
  ContactEducationsController,
} from './controller';
import { ContactEducationsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactEducationEntity], 'postgres'),
    ContactsModule,
    SchoolTypesModule,
  ],
  controllers: [
    ContactEducationsController,
    ContactEducationsCandidateController,
  ],
  providers: [ContactEducationsService, ContactEducationRepository],
  exports: [ContactEducationsService],
})
export class ContactEducationsModule {}
