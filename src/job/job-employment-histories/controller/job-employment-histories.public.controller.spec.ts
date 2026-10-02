import { Test, TestingModule } from '@nestjs/testing';

import { JobEmploymentHistoriesService } from '@/job/job-employment-histories/service';
import { JobEmploymentHistoriesPublicController } from './job-employment-histories.public.controller';

describe('JobEmploymentHistoriesPublicController', () => {
  let controller: JobEmploymentHistoriesPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobEmploymentHistoriesPublicController],
      providers: [JobEmploymentHistoriesService],
    }).compile();

    controller = module.get<JobEmploymentHistoriesPublicController>(
      JobEmploymentHistoriesPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
