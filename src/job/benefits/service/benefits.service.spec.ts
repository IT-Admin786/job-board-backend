import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitRepository } from '@/job/benefits/repository';
import { createTestingModule } from '@/shared/modules';
import { BenefitsService } from './benefits.service';

describe('BenefitsService', () => {
  let service: BenefitsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [BenefitEntity],
      providers: [BenefitRepository, BenefitsService],
    });

    service = module.get(BenefitsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
