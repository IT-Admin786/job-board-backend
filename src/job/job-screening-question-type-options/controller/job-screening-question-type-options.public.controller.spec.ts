import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import { JobScreeningQuestionTypeOptionsPublicController } from './job-screening-question-type-options.public.controller';

describe('JobScreeningQuestionTypeOptionsPublicController', () => {
  let controller: JobScreeningQuestionTypeOptionsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionTypeOptionsPublicController],
      providers: [
        {
          provide: JobScreeningQuestionTypeOptionsService,
          useValue: createMock<JobScreeningQuestionTypeOptionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionTypeOptionsPublicController>(
      JobScreeningQuestionTypeOptionsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
