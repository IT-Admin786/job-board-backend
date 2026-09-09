import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { JobApplicationModule } from '@/job/job-application/job-application.module';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobsService } from '@/job/jobs/service';
import { AddressesModule } from '@/school/addresses/addresses.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { JobsAdminController, JobsPublicController } from './controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobEntity], 'postgres'),
    JobApplicationModule,
    SchoolsModule,
    ContactsModule,
    AddressesModule,
    StaffsModule,
  ],
  controllers: [JobsAdminController, JobsPublicController],
  providers: [JobsService, JobRepository],
  exports: [JobsService],
})
export class JobsModule {}
