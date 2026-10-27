import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobScreeningQuestionsPublicController } from './job-screening-questions.public.controller';

describe('JobScreeningQuestionsPublicController', () => {
  let controller: JobScreeningQuestionsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobScreeningQuestionsPublicController],
      providers: [
        {
          provide: JobScreeningQuestionsService,
          useValue: createMock<JobScreeningQuestionsService>(),
        },
      ],
    }).compile();

    controller = module.get<JobScreeningQuestionsPublicController>(
      JobScreeningQuestionsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
