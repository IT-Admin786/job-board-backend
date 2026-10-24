import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobBenefitTemplateRepository } from '@/job/job-benefit-templates/repository';
import { JobBenefitTemplatesService } from './job-benefit-templates.service';

describe('JobBenefitTemplatesService', () => {
  let service: JobBenefitTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobBenefitTemplatesService,
        {
          provide: JobBenefitTemplateRepository,
          useValue: createMock<JobBenefitTemplateRepository>(),
        },
      ],
    }).compile();

    service = module.get<JobBenefitTemplatesService>(
      JobBenefitTemplatesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
