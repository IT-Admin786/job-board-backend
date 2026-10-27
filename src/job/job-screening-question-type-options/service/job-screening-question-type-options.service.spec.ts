import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import { JobScreeningQuestionTypeOptionRepository } from '@/job/job-screening-question-type-options/repository';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { JobScreeningQuestionTypeOptionsService } from './job-screening-question-type-options.service';

describe('JobScreeningQuestionTypeOptionsService', () => {
  let service: JobScreeningQuestionTypeOptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionTypeOptionsService,
        {
          provide: JobScreeningQuestionTypeOptionRepository,
          useValue: createMock<JobScreeningQuestionTypeOptionRepository>(),
        },
        {
          provide: JobScreeningQuestionTypesService,
          useValue: createMock<JobScreeningQuestionTypesService>(),
        },
        {
          provide: JobScreeningQuestionOptionsService,
          useValue: createMock<JobScreeningQuestionOptionsService>(),
        },
      ],
    }).compile();

    service = module.get<JobScreeningQuestionTypeOptionsService>(
      JobScreeningQuestionTypeOptionsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
