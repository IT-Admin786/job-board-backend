import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  ResumeFileValidatorService,
  ResumeMalwareScannerService,
  ResumeParserService,
  ResumeTextExtractorService,
  ResumeUploadService,
} from '@/job/job-application/service/resume';
import {
  JobApplicationsAdminController,
  JobApplicationsPublicController,
} from './controller';
import { JobApplicationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobApplicationEntity], 'postgres')],
  controllers: [
    JobApplicationsAdminController,
    JobApplicationsPublicController,
  ],
  providers: [
    JobApplicationsService,
    JobApplicationRepository,
    ResumeUploadService,
    ResumeFileValidatorService,
    ResumeMalwareScannerService,
    ResumeTextExtractorService,
    ResumeParserService,
  ],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
