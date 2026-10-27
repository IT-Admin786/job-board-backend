import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import { JobScreeningQuestionTypeOptionsAdminController } from './job-screening-question-type-options.admin.controller';

describe('JobScreeningQuestionTypeOptionsAdminController', () => {
  let controller: JobScreeningQuestionTypeOptionsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionTypeOptionsAdminController],
      providers: [
        {
          provide: JobScreeningQuestionTypeOptionsService,
          useValue: createMock<JobScreeningQuestionTypeOptionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionTypeOptionsAdminController>(
      JobScreeningQuestionTypeOptionsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
