import { Test, TestingModule } from '@nestjs/testing';

import { JobEducationsService } from '@/job/job-educations/service';
import { JobEducationsPublicController } from './job-educations.public.controller';

describe('JobEducationsPublicController', () => {
  let controller: JobEducationsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobEducationsPublicController],
      providers: [JobEducationsService],
    }).compile();

    controller = module.get<JobEducationsPublicController>(
      JobEducationsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
