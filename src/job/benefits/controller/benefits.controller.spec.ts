import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitRepository } from '@/job/benefits/repository';
import { BenefitsService } from '@/job/benefits/service';
import { createTestingModule } from '@/shared/modules';
import { BenefitsController } from './benefits.controller';

describe('BenefitsController', () => {
  let controller: BenefitsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [BenefitEntity],
      controllers: [BenefitsController],
      providers: [BenefitsService, BenefitRepository],
    });

    controller = module.get(BenefitsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
