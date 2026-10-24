import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionCustomOptionsService } from '@/job/job-screening-question-custom-options/service';
import { JobScreeningQuestionCustomOptionsPublicController } from './job-screening-question-custom-options.public.controller';

describe('JobScreeningQuestionCustomOptionsPublicController', () => {
  let controller: JobScreeningQuestionCustomOptionsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionCustomOptionsPublicController],
      providers: [JobScreeningQuestionCustomOptionsService],
    }).compile();

    controller = module.get<JobScreeningQuestionCustomOptionsPublicController>(
      JobScreeningQuestionCustomOptionsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
