import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BenefitsService } from '@/job/benefits/service';
import { BenefitsController } from './benefits.controller';

describe('BenefitsController', () => {
  let controller: BenefitsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BenefitsController],
      providers: [
        { provide: BenefitsService, useValue: createMock<BenefitsService>() },
      ],
    }).compile();

    controller = module.get<BenefitsController>(BenefitsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
