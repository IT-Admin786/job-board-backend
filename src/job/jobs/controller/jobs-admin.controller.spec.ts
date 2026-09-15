import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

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
import { createTestingModule } from '@/shared/modules';
import { JobsAdminController } from './jobs-admin.controller';

describe('JobsController', () => {
  let controller: JobsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [
        SchoolsModule,
        ContactsModule,
        AddressesModule,
        StaffsModule,
        JobApplicationsModule,
        JobCategoriesModule,
        JobProfilesModule,
      ],
      entities: [JobEntity],
      controllers: [JobsAdminController],
      providers: [JobsService, JobRepository],
    });

    controller = module.get(JobsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
