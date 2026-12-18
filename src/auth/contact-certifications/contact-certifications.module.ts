import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationRepository } from '@/auth/contact-certifications/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { CertificationAreasModule } from '@/common/certification-areas/certification-areas.module';
import {
  ContactCertificationsCandidateController,
  ContactCertificationsController,
} from './controller';
import { ContactCertificationsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactCertificationEntity], 'postgres'),
    ContactsModule,
    CertificationAreasModule,
  ],
  controllers: [
    ContactCertificationsController,
    ContactCertificationsCandidateController,
  ],
  providers: [ContactCertificationsService, ContactCertificationRepository],
  exports: [ContactCertificationsService],
})
export class ContactCertificationsModule {}
