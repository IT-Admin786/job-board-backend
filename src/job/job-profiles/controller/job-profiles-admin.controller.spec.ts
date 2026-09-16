import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfilesService } from '@/job/job-profiles/service';
import { createTestingModule } from '@/shared/modules';
import { JobProfilesController } from './job-profiles-admin.controller';

describe('JobProfilesController', () => {
  let controller: JobProfilesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileEntity],
      controllers: [JobProfilesController],
      providers: [JobProfilesService, JobProfileRepository],
    });

    controller = module.get(JobProfilesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
