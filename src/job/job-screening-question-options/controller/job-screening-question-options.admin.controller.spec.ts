import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import { JobScreeningQuestionOptionsAdminController } from './job-screening-question-options.admin.controller';

describe('JobScreeningQuestionOptionsAdminController', () => {
  let controller: JobScreeningQuestionOptionsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionOptionsAdminController],
      providers: [
        {
          provide: JobScreeningQuestionOptionsService,
          useValue: createMock<JobScreeningQuestionOptionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionOptionsAdminController>(
      JobScreeningQuestionOptionsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
