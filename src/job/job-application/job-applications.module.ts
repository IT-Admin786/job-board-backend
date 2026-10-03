import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { CertificationAreasModule } from '@/common/certification-areas/certification-areas.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  ResumeService,
} from '@/job/job-application/service';
import { JobAttachmentsModule } from '@/job/job-attachments/job-attachments.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { FileUploadModule } from '@/shared/modules';
import {
  JobApplicationsAdminController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationEntity], 'postgres'),
    ContactsModule,
    ContactAddressesModule,
    ContactEmploymentHistoriesModule,
    ContactLanguagesModule,
    LanguagesModule,
    CertificationAreasModule,
    JobAttachmentsModule,
    FileUploadModule,
    JobsModule,
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsPublicController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    ResumeService,
    AffindaResumeParserService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
