import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningIdealAnswerRepository } from '@/job/job-screening-ideal-answers/repository';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobScreeningIdealAnswersService } from './job-screening-ideal-answers.service';

describe('JobScreeningIdealAnswersService', () => {
  let service: JobScreeningIdealAnswersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobScreeningIdealAnswersService,
        {
          provide: JobScreeningIdealAnswerRepository,
          useValue: createMock<JobScreeningIdealAnswerRepository>(),
        },
        {
          provide: JobScreeningQuestionsService,
          useValue: createMock<JobScreeningQuestionsService>(),
        },
      ],
    }).compile();

    service = module.get<JobScreeningIdealAnswersService>(
      JobScreeningIdealAnswersService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
