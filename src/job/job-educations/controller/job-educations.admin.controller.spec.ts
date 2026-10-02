import { Test, TestingModule } from '@nestjs/testing';

import { JobEducationsService } from '@/job/job-educations/service';
import { JobEducationsAdminController } from './job-educations.admin.controller';

describe('JobEducationsAdminController', () => {
  let controller: JobEducationsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobEducationsAdminController],
      providers: [JobEducationsService],
    }).compile();

    controller = module.get<JobEducationsAdminController>(
      JobEducationsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
