import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { JobScreeningQuestionTypesPublicController } from './job-screening-question-types.public.controller';

describe('JobScreeningQuestionTypesPublicController', () => {
  let controller: JobScreeningQuestionTypesPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionTypesPublicController],
      providers: [
        {
          provide: JobScreeningQuestionTypesService,
          useValue: createMock<JobScreeningQuestionTypesService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionTypesPublicController>(
      JobScreeningQuestionTypesPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
