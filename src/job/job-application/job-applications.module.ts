import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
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
    // JobEntity is registered here (rather than importing JobsModule) so
    // JobApplicationsService can validate jobId against JobRepository
    // without a circular dependency — JobsModule already imports
    // JobApplicationsModule for countApplicants().
    TypeOrmModule.forFeature(
      [JobApplicationEntity, JobAttachmentEntity, JobEntity],
      'postgres',
    ),
    ContactsModule,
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
    ResumeService,
    ResumeFileValidatorService,
    ResumeStorageService,
    AffindaResumeParserService,
    ResumeNormalizerService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
