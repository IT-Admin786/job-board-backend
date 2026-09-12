import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { createTestingModule } from '@/shared/modules';
import { JobProfileTemplateRepository } from './job-profile-templates.repository';

describe('JobProfileTemplateRepository Integration Test', () => {
  let service: JobProfileTemplateRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobProfileTemplateEntity],
      providers: [JobProfileTemplateRepository],
    });

    service = module.get(JobProfileTemplateRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
