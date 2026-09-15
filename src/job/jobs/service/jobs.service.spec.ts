import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { JobApplicationsModule } from '@/job/job-application/job-applications.module';
import { JobCategoriesModule } from '@/job/job-categories/job-categories.module';
import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { AddressesModule } from '@/school/addresses/addresses.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { createTestingModule } from '@/shared/modules';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  let service: JobsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [
        AddressesModule,
        ContactsModule,
        SchoolsModule,
        StaffsModule,
        JobApplicationsModule,
        JobCategoriesModule,
        JobProfilesModule,
      ],
      entities: [JobEntity],
      providers: [JobRepository, JobsService],
    });

    service = module.get(JobsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
