import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { JobScreeningQuestionRepository } from '@/job/job-screening-questions/repository';
import { JobsService } from '@/job/jobs/service';
import { JobScreeningQuestionsService } from './job-screening-questions.service';

describe('JobScreeningQuestionsService', () => {
  let service: JobScreeningQuestionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionsService,
        {
          provide: JobScreeningQuestionRepository,
          useValue: createMock<JobScreeningQuestionRepository>(),
        },
        { provide: JobsService, useValue: createMock<JobsService>() },
        {
          provide: JobScreeningQuestionTypesService,
          useValue: createMock<JobScreeningQuestionTypesService>(),
        },
      ],
    }).compile();

    service = module.get<JobScreeningQuestionsService>(
      JobScreeningQuestionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
