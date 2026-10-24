import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { JobScreeningQuestionTypesAdminController } from './job-screening-question-types.admin.controller';

describe('JobScreeningQuestionTypesAdminController', () => {
  let controller: JobScreeningQuestionTypesAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionTypesAdminController],
      providers: [JobScreeningQuestionTypesService],
    }).compile();

    controller = module.get<JobScreeningQuestionTypesAdminController>(
      JobScreeningQuestionTypesAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
