import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobScreeningQuestionsAdminController } from './job-screening-questions.admin.controller';

describe('JobScreeningQuestionsAdminController', () => {
  let controller: JobScreeningQuestionsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionsAdminController],
      providers: [
        {
          provide: JobScreeningQuestionsService,
          useValue: createMock<JobScreeningQuestionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionsAdminController>(
      JobScreeningQuestionsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
