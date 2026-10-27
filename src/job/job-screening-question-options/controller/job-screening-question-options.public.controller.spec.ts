import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import { JobScreeningQuestionOptionsPublicController } from './job-screening-question-options.public.controller';

describe('JobScreeningQuestionOptionsPublicController', () => {
  let controller: JobScreeningQuestionOptionsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionOptionsPublicController],
      providers: [
        {
          provide: JobScreeningQuestionOptionsService,
          useValue: createMock<JobScreeningQuestionOptionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionOptionsPublicController>(
      JobScreeningQuestionOptionsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
