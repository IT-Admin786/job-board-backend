import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobBenefitTemplateRepository } from '@/job/job-benefit-templates/repository';
import { createTestingModule } from '@/shared/modules';
import { JobBenefitTemplatesService } from './job-benefit-templates.service';

describe('JobBenefitTemplatesService', () => {
  let service: JobBenefitTemplatesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobBenefitTemplateEntity],
      providers: [JobBenefitTemplateRepository, JobBenefitTemplatesService],
    });

    service = module.get(JobBenefitTemplatesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
