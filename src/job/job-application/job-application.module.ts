import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobApplicationService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobApplicationEntity], 'postgres')],
  providers: [JobApplicationService, JobApplicationRepository],
  exports: [JobApplicationService],
})
export class JobApplicationModule {}
