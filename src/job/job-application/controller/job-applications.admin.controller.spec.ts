import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobAttachmentsModule } from '@/job/job-attachments/job-attachments.module';
import { JobEntity } from '@/job/jobs/entity';
import { JobsModule } from '@/job/jobs/jobs.module';
import { createTestingModule, FileUploadModule } from '@/shared/modules';
import { JobApplicationsAdminController } from './job-applications.admin.controller';

describe('JobApplicationsAdminController', () => {
  let controller: JobApplicationsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [JobsModule, FileUploadModule, JobAttachmentsModule],
      entities: [JobApplicationEntity, JobEntity],
      controllers: [JobApplicationsAdminController],
      providers: [JobApplicationRepository, JobApplicationsService],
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
