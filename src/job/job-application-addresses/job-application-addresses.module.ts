import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationsModule } from '@/job/job-application/job-applications.module';
import {
  JobApplicationAddressesAdminController,
  JobApplicationAddressesPublicController,
} from './controller';
import { JobApplicationAddressEntity } from './entity';
import { JobApplicationAddressRepository } from './repository';
import { JobApplicationAddressesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationAddressEntity], 'postgres'),
    JobApplicationsModule,
  ],
  controllers: [
    JobApplicationAddressesAdminController,
    JobApplicationAddressesPublicController,
  ],
  providers: [JobApplicationAddressesService, JobApplicationAddressRepository],
  exports: [JobApplicationAddressesService],
})
export class JobApplicationAddressesModule {}
