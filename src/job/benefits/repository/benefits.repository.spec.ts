import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BenefitEntity } from '@/job/benefits/entity';
import { createTestingModule } from '@/shared/modules';
import { BenefitRepository } from './benefits.repository';

describe('BenefitRepository Integration Test', () => {
  let service: BenefitRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [BenefitEntity],
      providers: [BenefitRepository],
    });

    service = module.get(BenefitRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
