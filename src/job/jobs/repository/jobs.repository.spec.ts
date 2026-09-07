import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobEntity } from '@/job/jobs/entity';
import { createTestingModule } from '@/shared/modules';
import { JobRepository } from './jobs.repository';

describe('JobRepository Integration Test', () => {
  let repository: JobRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobEntity, JobApplicationEntity],
      providers: [JobRepository],
    });

    repository = module.get(JobRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
