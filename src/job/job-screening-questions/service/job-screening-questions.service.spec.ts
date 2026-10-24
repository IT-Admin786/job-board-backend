import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionsService } from './job-screening-questions.service';

describe('JobScreeningQuestionsService', () => {
  let service: JobScreeningQuestionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningQuestionsService],
    }).compile();

    service = module.get<JobScreeningQuestionsService>(
      JobScreeningQuestionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
