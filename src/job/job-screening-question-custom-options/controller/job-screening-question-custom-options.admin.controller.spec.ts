import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionCustomOptionsService } from '@/job/job-screening-question-custom-options/service';
import { JobScreeningQuestionCustomOptionsAdminController } from './job-screening-question-custom-options.admin.controller';

describe('JobScreeningQuestionCustomOptionsAdminController', () => {
  let controller: JobScreeningQuestionCustomOptionsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionCustomOptionsAdminController],
      providers: [JobScreeningQuestionCustomOptionsService],
    }).compile();

    controller = module.get<JobScreeningQuestionCustomOptionsAdminController>(
      JobScreeningQuestionCustomOptionsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
