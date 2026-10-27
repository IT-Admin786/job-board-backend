import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypeRepository } from '@/job/job-screening-question-types/repository';
import { JobScreeningQuestionTypesService } from './job-screening-question-types.service';

describe('JobScreeningQuestionTypesService', () => {
  let service: JobScreeningQuestionTypesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionTypesService,
        {
          provide: JobScreeningQuestionTypeRepository,
          useValue: createMock<JobScreeningQuestionTypeRepository>(),
        },
      ],
    }).compile();

    service = module.get<JobScreeningQuestionTypesService>(
      JobScreeningQuestionTypesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
