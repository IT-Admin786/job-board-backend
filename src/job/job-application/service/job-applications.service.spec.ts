import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreasModule } from '@/common/certification-areas/certification-areas.module';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobEntity } from '@/job/jobs/entity';
import { JobsModule } from '@/job/jobs/jobs.module';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationsService } from './job-applications.service';

describe('JobApplicationsService', () => {
  let service: JobApplicationsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [JobsModule, CertificationAreasModule],
      entities: [JobApplicationEntity, JobEntity],
      providers: [JobApplicationRepository, JobApplicationsService],
    });

    service = module.get(JobApplicationsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
