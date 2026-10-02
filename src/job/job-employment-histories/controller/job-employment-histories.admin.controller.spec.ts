import { Test, TestingModule } from '@nestjs/testing';

import { JobEmploymentHistoriesService } from '@/job/job-employment-histories/service';
import { JobEmploymentHistoriesAdminController } from './job-employment-histories.admin.controller';

describe('JobEmploymentHistoriesAdminController', () => {
  let controller: JobEmploymentHistoriesAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobEmploymentHistoriesAdminController],
      providers: [JobEmploymentHistoriesService],
    }).compile();

    controller = module.get<JobEmploymentHistoriesAdminController>(
      JobEmploymentHistoriesAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
