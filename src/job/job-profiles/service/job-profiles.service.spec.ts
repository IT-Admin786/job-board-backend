import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { createTestingModule } from '@/shared/modules';
import { JobProfilesService } from './job-profiles.service';

describe('JobProfilesService', () => {
  let service: JobProfilesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileEntity],
      providers: [JobProfileRepository, JobProfilesService],
    });

    service = module.get(JobProfilesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
