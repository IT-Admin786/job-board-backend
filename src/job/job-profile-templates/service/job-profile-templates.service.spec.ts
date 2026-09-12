import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplateRepository } from '@/job/job-profile-templates/repository';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileRepository } from '@/job/job-profiles/repository';
import { JobProfilesService } from '@/job/job-profiles/service';
import { createTestingModule } from '@/shared/modules';
import { JobProfileTemplatesService } from './job-profile-templates.service';

describe('JobProfileTemplatesService', () => {
  let service: JobProfileTemplatesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileTemplateEntity, JobProfileEntity],
      providers: [
        JobProfileTemplateRepository,
        JobProfileTemplatesService,
        JobProfileRepository,
        JobProfilesService,
      ],
    });

    service = module.get(JobProfileTemplatesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
