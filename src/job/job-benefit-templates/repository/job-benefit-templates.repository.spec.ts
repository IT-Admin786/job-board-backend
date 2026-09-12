import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { createTestingModule } from '@/shared/modules';
import { JobBenefitTemplateRepository } from './job-benefit-templates.repository';

describe('JobBenefitTemplateRepository Integration Test', () => {
  let service: JobBenefitTemplateRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobBenefitTemplateEntity],
      providers: [JobBenefitTemplateRepository],
    });

    service = module.get(JobBenefitTemplateRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
