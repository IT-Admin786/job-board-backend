import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { createTestingModule } from '@/shared/modules';
import { JobProfileRepository } from './job-profiles.repository';

describe('JobProfileRepository Integration Test', () => {
  let service: JobProfileRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileEntity],
      providers: [JobProfileRepository],
    });

    service = module.get(JobProfileRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
