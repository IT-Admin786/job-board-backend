import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplateRepository } from '@/job/job-profile-templates/repository';
import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { createTestingModule } from '@/shared/modules';
import { JobProfileTemplatesService } from './job-profile-templates.service';

describe('JobProfileTemplatesService', () => {
  let service: JobProfileTemplatesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileTemplateEntity],
      imports: [JobProfilesModule],
      providers: [JobProfileTemplateRepository, JobProfileTemplatesService],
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
