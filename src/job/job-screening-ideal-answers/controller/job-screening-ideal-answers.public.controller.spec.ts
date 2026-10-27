import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
import { JobScreeningIdealAnswersPublicController } from './job-screening-ideal-answers.public.controller';

describe('JobScreeningIdealAnswersPublicController', () => {
  let controller: JobScreeningIdealAnswersPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningIdealAnswersPublicController],
      providers: [
        {
          provide: JobScreeningIdealAnswersService,
          useValue: createMock<JobScreeningIdealAnswersService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningIdealAnswersPublicController>(
      JobScreeningIdealAnswersPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
