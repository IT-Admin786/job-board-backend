import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypesService } from './job-screening-question-types.service';

describe('JobScreeningQuestionTypesService', () => {
  let service: JobScreeningQuestionTypesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningQuestionTypesService],
    }).compile();

    service = module.get<JobScreeningQuestionTypesService>(
      JobScreeningQuestionTypesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
