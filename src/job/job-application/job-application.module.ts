import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';

@Module({
  imports: [TypeOrmModule.forFeature([JobApplicationEntity], 'postgres')],
  providers: [JobApplicationRepository],
  exports: [JobApplicationRepository],
})
export class JobApplicationModule {}
