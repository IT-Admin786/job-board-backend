import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
import { JobScreeningIdealAnswersAdminController } from './job-screening-ideal-answers.admin.controller';

describe('JobScreeningIdealAnswersAdminController', () => {
  let controller: JobScreeningIdealAnswersAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningIdealAnswersAdminController],
      providers: [
        {
          provide: JobScreeningIdealAnswersService,
          useValue: createMock<JobScreeningIdealAnswersService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningIdealAnswersAdminController>(
      JobScreeningIdealAnswersAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
