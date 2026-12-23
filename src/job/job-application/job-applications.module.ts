import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultJobOptions } from 'bullmq';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactCertificationsModule } from '@/auth/contact-certifications/contact-certifications.module';
import { ContactDocumentsModule } from '@/auth/contact-documents/contact-documents.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { MobileNumbersModule } from '@/auth/mobile-numbers/mobile-numbers.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { JobApplicationActivitiesModule } from '@/job/job-application-activities/job-application-activities.module';
import { JobApplicationQuestionAnswersModule } from '@/job/job-application-question-answers/job-application-question-answers.module';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationProcessor } from '@/job/job-application/processor';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  JobApplicationNotificationsService,
  JobApplicationsCandidateService,
  ResumeService,
} from '@/job/job-application/service';
import { JobAttachmentsModule } from '@/job/job-attachments/job-attachments.module';
import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { QueueNameEnum } from '@/shared/constants/queue';
import { FileUploadModule } from '@/shared/modules';
import {
  JobApplicationsAdminController,
  JobApplicationsCandidateController,
  JobApplicationsEmployerController,
  JobApplicationsPublicController,
} from './controller';
import {
  JobApplicationContactSyncService,
  JobApplicationQueue,
  JobApplicationsService,
} from './service';

const APPLICATION_QUEUE_DEFAULT_OPTIONS: DefaultJobOptions = {
  // 1 try + 4 retries at 10s, 20s, 40s, 80s.
  attempts: 5,
  backoff: { type: 'exponential', delay: 10_000 },
  removeOnComplete: { count: 1000 },
  // Failed jobs are kept for a week so they can be inspected.
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueNameEnum.APPLICATION_QUEUE,
      defaultJobOptions: APPLICATION_QUEUE_DEFAULT_OPTIONS,
    }),
    TypeOrmModule.forFeature([JobApplicationEntity], 'postgres'),
    ContactsModule,
    StaffsModule,
    ContactAddressesModule,
    ContactDocumentsModule,
    JwtModule,
    ContactEmploymentHistoriesModule,
    ContactEducationsModule,
    ContactCertificationsModule,
    MobileNumbersModule,
    ContactLanguagesModule,
    LanguagesModule,
    JobAttachmentsModule,
    FileUploadModule,
    JobsModule,
    JobScreeningQuestionsModule,
    JobApplicationActivitiesModule,
    JobApplicationQuestionAnswersModule,
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsCandidateController,
    JobApplicationsPublicController,
    JobApplicationsEmployerController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationsCandidateService,
    JobApplicationRepository,
    ResumeService,
    AffindaResumeParserService,
    JobApplicationNotificationsService,
    JobApplicationQueue,
    JobApplicationContactSyncService,
    JobApplicationProcessor,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
