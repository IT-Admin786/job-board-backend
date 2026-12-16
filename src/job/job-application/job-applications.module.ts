import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactDocumentsModule } from '@/auth/contact-documents/contact-documents.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { JobApplicationActivitiesModule } from '@/job/job-application-activities/job-application-activities.module';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  JobApplicationNotificationsService,
  ResumeService,
} from '@/job/job-application/service';
import { JobAttachmentsModule } from '@/job/job-attachments/job-attachments.module';
import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { FileUploadModule } from '@/shared/modules';
import {
  JobApplicationsAdminController,
  JobApplicationsCandidateController,
  JobApplicationsEmployerController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationEntity], 'postgres'),
    ContactsModule,
    StaffsModule,
    ContactAddressesModule,
    ContactDocumentsModule,
    JwtModule,
    ContactEmploymentHistoriesModule,
    ContactLanguagesModule,
    LanguagesModule,
    JobAttachmentsModule,
    FileUploadModule,
    JobsModule,
    JobScreeningQuestionsModule,
    JobApplicationActivitiesModule,
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsCandidateController,
    JobApplicationsPublicController,
    JobApplicationsEmployerController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    ResumeService,
    AffindaResumeParserService,
    JobApplicationNotificationsService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
