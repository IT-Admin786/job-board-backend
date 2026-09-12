import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { JobApplicationsModule } from '@/job/job-application/job-applications.module';
import { JobCategoriesModule } from '@/job/job-categories/job-categories.module';
import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobsService } from '@/job/jobs/service';
import { AddressesModule } from '@/school/addresses/addresses.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { JobsAdminController, JobsPublicController } from './controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobEntity], 'postgres'),
    JobApplicationsModule,
    SchoolsModule,
    ContactsModule,
    AddressesModule,
    StaffsModule,
    JobCategoriesModule,
    JobProfilesModule,
  ],
  controllers: [JobsAdminController, JobsPublicController],
  providers: [JobsService, JobRepository],
  exports: [JobsService],
})
export class JobsModule {}
