import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionCustomOptionsService } from './job-screening-question-custom-options.service';

describe('JobScreeningQuestionCustomOptionsService', () => {
  let service: JobScreeningQuestionCustomOptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningQuestionCustomOptionsService],
    }).compile();

    service = module.get<JobScreeningQuestionCustomOptionsService>(
      JobScreeningQuestionCustomOptionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
