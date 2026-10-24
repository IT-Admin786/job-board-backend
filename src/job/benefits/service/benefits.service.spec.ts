import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BenefitRepository } from '@/job/benefits/repository';
import { BenefitsService } from './benefits.service';

describe('BenefitsService', () => {
  let service: BenefitsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BenefitsService,
        {
          provide: BenefitRepository,
          useValue: createMock<BenefitRepository>(),
        },
      ],
    }).compile();

    service = module.get<BenefitsService>(BenefitsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
