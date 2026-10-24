import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypeOptionsService } from './job-screening-question-type-options.service';

describe('JobScreeningQuestionTypeOptionsService', () => {
  let service: JobScreeningQuestionTypeOptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningQuestionTypeOptionsService],
    }).compile();

    service = module.get<JobScreeningQuestionTypeOptionsService>(
      JobScreeningQuestionTypeOptionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
