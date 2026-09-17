import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationsAdminController } from './job-applications.admin.controller';

describe('JobApplicationsAdminController', () => {
  let controller: JobApplicationsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobApplicationEntity, JobEntity],
      controllers: [JobApplicationsAdminController],
      providers: [
        JobApplicationRepository,
        JobRepository,
        JobApplicationsService,
      ],
    });

    controller = module.get(JobApplicationsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
