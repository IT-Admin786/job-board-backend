import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationsService } from './job-applications.service';

describe('JobApplicationsService', () => {
  let service: JobApplicationsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobApplicationEntity],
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
