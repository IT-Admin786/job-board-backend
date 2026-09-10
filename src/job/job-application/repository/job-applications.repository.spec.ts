import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationRepository } from './job-applications.repository';

describe('JobApplicationRepository', () => {
  let repository: JobApplicationRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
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
