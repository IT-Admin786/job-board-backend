import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobBenefitTemplateRepository } from '@/job/job-benefit-templates/repository';
import { JobBenefitTemplatesService } from '@/job/job-benefit-templates/service';
import { createTestingModule } from '@/shared/modules';
import { JobBenefitTemplatesController } from './job-benefit-templates-admin.controller';

describe('JobBenefitTemplatesController', () => {
  let controller: JobBenefitTemplatesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobBenefitTemplateEntity],
      controllers: [JobBenefitTemplatesController],
      providers: [JobBenefitTemplatesService, JobBenefitTemplateRepository],
    });

    controller = module.get(JobBenefitTemplatesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
