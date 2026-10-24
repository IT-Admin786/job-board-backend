import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningIdealAnswersService } from './job-screening-ideal-answers.service';

describe('JobScreeningIdealAnswersService', () => {
  let service: JobScreeningIdealAnswersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JobScreeningIdealAnswersService],
    }).compile();

    service = module.get<JobScreeningIdealAnswersService>(
      JobScreeningIdealAnswersService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
