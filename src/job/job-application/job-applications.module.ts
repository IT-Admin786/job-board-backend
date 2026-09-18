import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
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
import {
  JobApplicationsAdminController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [
    // JobEntity/ContactEmploymentHistoryEntity/ContactLanguageEntity are
    // registered here (rather than importing their owning modules) so this
    // module can persist resume-parsed data onto them without a circular
    // dependency — JobsModule already imports JobApplicationsModule for
    // countApplicants(), and the contact-employment-histories/
    // contact-languages modules only expose unimplemented CRUD stubs (see
    // ContactEmploymentHistoriesService/ContactLanguagesService) that this
    // resume-upload flow doesn't use.
    TypeOrmModule.forFeature(
      [
        JobApplicationEntity,
        JobAttachmentEntity,
        JobEntity,
        ContactEmploymentHistoryEntity,
        ContactLanguageEntity,
      ],
      'postgres',
    ),
    ContactsModule,
    LanguagesModule,
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsPublicController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    JobAttachmentRepository,
    JobRepository,
    ContactEmploymentHistoryRepository,
    ContactLanguageRepository,
    ResumeService,
    ResumeFileValidatorService,
    ResumeStorageService,
    AffindaResumeParserService,
    ResumeNormalizerService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
