import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobProfileTemplatesService } from '@/job/job-profile-templates/service';
import { JobProfileTemplatesPublicController } from './job-profile-templates.public.controller';

describe('JobProfileTemplatesPublicController', () => {
  let controller: JobProfileTemplatesPublicController;
  let service: JobProfileTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobProfileTemplatesPublicController],
      providers: [
        {
          provide: JobProfileTemplatesService,
          useValue: createMock<JobProfileTemplatesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobProfileTemplatesPublicController>(
      JobProfileTemplatesPublicController,
    );
    service = module.get<JobProfileTemplatesService>(
      JobProfileTemplatesService,
    );
  });

  it('returns active templates in the pagination format', async () => {
    const dto = { page: 1, limit: 10, jobProfileId: 'profile-1' };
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
