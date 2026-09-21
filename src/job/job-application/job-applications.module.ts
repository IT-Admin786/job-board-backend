import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
import { JobAttachmentsService } from '@/job/job-application/job-attachments/service';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  ResumeFileValidatorService,
  ResumeNormalizerService,
  ResumeService,
  ResumeStorageService,
} from '@/job/job-application/service';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { FileUploadModule } from '@/shared/modules';
import {
  JobApplicationsAdminController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [
    // JobEntity/JobAttachmentEntity are registered here (rather than
    // importing their owning modules) so this module can persist
    // resume-parsed data onto them without a circular dependency — JobsModule
    // already imports JobApplicationsModule for countApplicants(), and
    // job-attachments has no module of its own (it's a sub-feature of this
    // one). ContactEmploymentHistoriesModule/ContactLanguagesModule/
    // ContactAddressesModule are imported directly (rather than registering
    // their entities here too) so ResumeService can depend on their
    // services instead of injecting those repositories itself.
    TypeOrmModule.forFeature(
      [JobApplicationEntity, JobAttachmentEntity, JobEntity],
      'postgres',
    ),
    ContactsModule,
    ContactAddressesModule,
    ContactEmploymentHistoriesModule,
    ContactLanguagesModule,
    LanguagesModule,
    // ResumeStorageService injects LocalStorageProvider, exported by this
    // @Global() module — explicitly imported anyway so isolated test
    // module graphs (createTestingModule, which don't inherit AppModule's
    // globals) can still resolve it.
    FileUploadModule,
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsPublicController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    JobAttachmentRepository,
    JobAttachmentsService,
    JobRepository,
    ResumeService,
    ResumeFileValidatorService,
    ResumeStorageService,
    AffindaResumeParserService,
    ResumeNormalizerService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
