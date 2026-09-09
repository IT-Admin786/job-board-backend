import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationsRepository } from '@/job/job-application/repository';
import { JobApplicationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobApplicationEntity], 'postgres')],
  providers: [JobApplicationsService, JobApplicationsRepository],
  exports: [JobApplicationsService],
})
export class JobApplicationsModule {}
