import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobBenefitTemplatesService } from '@/job/job-benefit-templates/service';
import { JobBenefitTemplatesController } from './job-benefit-templates-admin.controller';

describe('JobBenefitTemplatesController', () => {
  let controller: JobBenefitTemplatesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobBenefitTemplatesController],
      providers: [
        {
          provide: JobBenefitTemplatesService,
          useValue: createMock<JobBenefitTemplatesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobBenefitTemplatesController>(
      JobBenefitTemplatesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
