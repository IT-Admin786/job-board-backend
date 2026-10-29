import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionOptionRepository } from '@/job/job-screening-question-options/repository';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobScreeningQuestionOptionsService } from './job-screening-question-options.service';

describe('JobScreeningQuestionOptionsService', () => {
  let service: JobScreeningQuestionOptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionOptionsService,
        {
          provide: JobScreeningQuestionOptionRepository,
          useValue: createMock<JobScreeningQuestionOptionRepository>(),
        },
        {
          provide: JobScreeningQuestionsService,
          useValue: createMock<JobScreeningQuestionsService>(),
        },
      ],
    }).compile();

    service = module.get<JobScreeningQuestionOptionsService>(
      JobScreeningQuestionOptionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
