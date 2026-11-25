import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';

import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTemplateRepository } from '@/job/job-screening-question-templates/repository';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import { JobScreeningQuestionTemplatesService } from './job-screening-question-templates.service';

const JOB_ID = '40d625c5-3af1-46ee-8ab9-4414825fb7c6';
const WEEKENDS = 'Are you comfortable working weekends?';
const DRIVING = 'Do you have a driving licence?';

describe('JobScreeningQuestionTemplatesService', () => {
  let service: JobScreeningQuestionTemplatesService;
  let repository: DeepMocked<JobScreeningQuestionTemplateRepository>;
  let jobScreeningQuestionsService: DeepMocked<JobScreeningQuestionsService>;

  const owner = createMock<EmployerJobOwner>();

  const template = (question: string): JobScreeningQuestionTemplateEntity => ({
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    question,
  });

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionTemplatesService,
        {
          provide: JobScreeningQuestionTemplateRepository,
          useValue: createMock<JobScreeningQuestionTemplateRepository>(),
        },
        {
          provide: JobScreeningQuestionTypesService,
          useValue: createMock<JobScreeningQuestionTypesService>(),
        },
        {
          provide: JobScreeningQuestionsService,
          useValue: createMock<JobScreeningQuestionsService>(),
        },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    service = module.get(JobScreeningQuestionTemplatesService);
    repository = module.get(JobScreeningQuestionTemplateRepository);
    jobScreeningQuestionsService = module.get(JobScreeningQuestionsService);

    repository.findAll.mockResolvedValue([
      [template(WEEKENDS), template(DRIVING)],
      2,
    ]);
  });

  describe('findAllForEmployer', () => {
    it('flags the templates whose question the job already has', async () => {
      jobScreeningQuestionsService.findAddedQuestions.mockResolvedValue(
        new Set([WEEKENDS]),
      );

      const result = await service.findAllForEmployer(
        { jobId: JOB_ID, search: 'you' },
        owner,
      );

      expect(repository.findAll).toHaveBeenCalledWith({ search: 'you' });
      expect(
        jobScreeningQuestionsService.findAddedQuestions,
      ).toHaveBeenCalledWith(JOB_ID, [WEEKENDS, DRIVING], owner);
      expect(result.total).toBe(2);
      expect(
        result.data.map(({ question, isAdded }) => ({ question, isAdded })),
      ).toEqual([
        { question: WEEKENDS, isAdded: true },
        { question: DRIVING, isAdded: false },
      ]);
    });

    it('flags nothing without a job', async () => {
      const result = await service.findAllForEmployer({}, owner);

      expect(
        jobScreeningQuestionsService.findAddedQuestions,
      ).not.toHaveBeenCalled();
      expect(result.data.every(({ isAdded }) => !isAdded)).toBe(true);
    });

    it("rejects a job the employer doesn't own", async () => {
      jobScreeningQuestionsService.findAddedQuestions.mockRejectedValue(
        new BadRequestException('Job not found'),
      );

      await expect(
        service.findAllForEmployer({ jobId: JOB_ID }, owner),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
