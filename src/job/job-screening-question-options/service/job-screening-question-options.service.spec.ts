import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionOptionsService } from './job-screening-question-options.service';

describe('JobScreeningQuestionOptionsService', () => {
  let service: JobScreeningQuestionOptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningQuestionOptionsService],
    }).compile();

    service = module.get<JobScreeningQuestionOptionsService>(
      JobScreeningQuestionOptionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
