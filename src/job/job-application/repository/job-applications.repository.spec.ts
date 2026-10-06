import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobAttachmentsModule } from '@/job/job-attachments/job-attachments.module';
import { createTestingModule, FileUploadModule } from '@/shared/modules';
import { JobApplicationRepository } from './job-applications.repository';

describe('JobApplicationRepository', () => {
  let repository: JobApplicationRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [FileUploadModule, JobAttachmentsModule],
      entities: [JobApplicationEntity],
      providers: [JobApplicationRepository],
    });

    repository = module.get(JobApplicationRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
