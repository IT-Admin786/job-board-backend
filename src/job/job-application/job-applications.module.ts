import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  ResumeFileValidatorService,
  ResumeMalwareScannerService,
  ResumeNormalizerService,
  ResumeService,
  ResumeStorageService,
} from '@/job/job-application/service';
import {
  JobApplicationsAdminController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobApplicationEntity, JobAttachmentEntity],
      'postgres',
    ),
  ],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsPublicController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    JobAttachmentRepository,
    ResumeService,
    ResumeFileValidatorService,
    ResumeMalwareScannerService,
    ResumeStorageService,
    AffindaResumeParserService,
    ResumeNormalizerService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
