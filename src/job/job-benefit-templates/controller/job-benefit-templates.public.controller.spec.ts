import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobBenefitTemplatesService } from '@/job/job-benefit-templates/service';
import { JobBenefitTemplatesPublicController } from './job-benefit-templates.public.controller';

describe('JobBenefitTemplatesPublicController', () => {
  let controller: JobBenefitTemplatesPublicController;
  let service: JobBenefitTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobBenefitTemplatesPublicController],
      providers: [
        {
          provide: JobBenefitTemplatesService,
          useValue: createMock<JobBenefitTemplatesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobBenefitTemplatesPublicController>(
      JobBenefitTemplatesPublicController,
    );
    service = module.get<JobBenefitTemplatesService>(
      JobBenefitTemplatesService,
    );
  });

  it('returns active templates in the pagination format', async () => {
    const dto = { page: 1, limit: 10 };
    const findSpy = jest
      .spyOn(service, 'findAll')
      .mockResolvedValue({ data: [], total: 0 });

    await expect(controller.findAll(dto)).resolves.toMatchObject({
      success: true,
      data: [],
      total: 0,
    });
    // No status is passed, so the repository keeps to active templates.
    expect(findSpy).toHaveBeenCalledWith(dto);
  });
});
