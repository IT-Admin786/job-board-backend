import { createMock } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import { JobApplicationQuestionAnswerRepository } from '@/job/job-application-question-answers/repository';
import { JobApplicationQuestionAnswersService } from '@/job/job-application-question-answers/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationsCandidateService,
  JobApplicationsService,
} from '@/job/job-application/service';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
import { JobApplicationStatusEnum } from '@/job/types';

const JOB_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const CANDIDATE_ID = '5e4d3c2b-1a09-4f8e-9d7c-6b5a4f3e2d1c';
const CANDIDATE = {
  ...createMock<ContactEntity>(),
  contactId: CANDIDATE_ID,
};
const REQUIRED_QUESTION_ID = '0b6a8f0e-1d2c-4b3a-9e8f-7a6b5c4d3e2f';
const OPTIONAL_QUESTION_ID = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f';
const CHECKBOX_QUESTION_ID = '3d2c1b0a-9f8e-4d7c-8b6a-5f4e3d2c1b0a';

const createQuestion = (
  jobScreeningQuestionId: string,
  isRequired: boolean,
  questionInputType = JobScreeningQuestionInputType.RADIO,
): JobScreeningQuestionEntity => ({
  ...createMock<JobScreeningQuestionEntity>(),
  jobScreeningQuestionId,
  jobId: JOB_ID,
  isRequired,
  questionInputType,
  options: [{ value: 'yes' }, { value: 'no' }] as never,
  idealAnswers: [],
  minValue: null,
  maxValue: null,
});

const createAnswer = (jobScreeningQuestionId: string, answerValue = 'yes') => ({
  jobScreeningQuestionId,
  answerLabel: answerValue,
  answerValue,
});

const MANAGER = createMock<EntityManager>();

describe('JobApplicationsCandidateService', () => {
  let service: JobApplicationsCandidateService;

  const jobApplicationQuestionAnswerRepository =
    createMock<JobApplicationQuestionAnswerRepository>();
  const jobApplicationsService = createMock<JobApplicationsService>();
  const jobScreeningQuestionsService =
    createMock<JobScreeningQuestionsService>();

  const mockApplication = (status: JobApplicationStatusEnum) => {
    const jobApplication = {
      ...createMock<JobApplicationEntity>(),
      jobApplicationId: JOB_APPLICATION_ID,
      jobId: JOB_ID,
      contactId: CANDIDATE_ID,
      status,
    };
    jobApplicationsService.findById.mockResolvedValue(jobApplication);
    jobApplicationsService.assertOwner.mockImplementation((application) => {
      if (application.contactId !== CANDIDATE_ID) {
        throw new ForbiddenException('not yours');
      }
    });
    jobApplicationsService.checkIsDraft.mockImplementation((application) => {
      if (application.status !== JobApplicationStatusEnum.DRAFT) {
        throw new ConflictException('submitted');
      }
    });
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationsCandidateService,
        JobApplicationQuestionAnswersService,
        {
          provide: JobApplicationQuestionAnswerRepository,
          useValue: jobApplicationQuestionAnswerRepository,
        },
        { provide: JobApplicationsService, useValue: jobApplicationsService },
        {
          provide: JobScreeningQuestionsService,
          useValue: jobScreeningQuestionsService,
        },
      ],
    }).compile();

    service = module.get(JobApplicationsCandidateService);
    mockApplication(JobApplicationStatusEnum.DRAFT);
    jobScreeningQuestionsService.findByJobId.mockResolvedValue([
      createQuestion(REQUIRED_QUESTION_ID, true),
      createQuestion(OPTIONAL_QUESTION_ID, false),
    ]);
    jobApplicationQuestionAnswerRepository.findByQuestionIds.mockResolvedValue(
      [],
    );
    // A successful submit runs the answers' save in its transaction.
    jobApplicationsService.submit.mockImplementation(
      async (_jobApplicationId, _ownerContactId, inTransaction) => {
        await inTransaction?.(MANAGER);
        return true;
      },
    );
    jobApplicationQuestionAnswerRepository.createMany.mockImplementation(
      (data) =>
        Promise.resolve(
          data as unknown as JobApplicationQuestionAnswerEntity[],
        ),
    );
  });

  describe('submitScreeningAnswers', () => {
    it('saves the answers and submits the application', async () => {
      const answers = [createAnswer(REQUIRED_QUESTION_ID)];

      await service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
        answers,
      });

      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).toHaveBeenCalledWith(
        [
          {
            ...answers[0],
            jobApplicationId: JOB_APPLICATION_ID,
            isIdeal: false,
            allowsMultipleAnswers: false,
          },
        ],
        MANAGER,
      );
      expect(jobApplicationsService.submit).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        CANDIDATE_ID,
        expect.any(Function),
      );
    });

    describe('answering a question more than once', () => {
      beforeEach(() => {
        jobScreeningQuestionsService.findByJobId.mockResolvedValue([
          createQuestion(REQUIRED_QUESTION_ID, true),
          createQuestion(
            CHECKBOX_QUESTION_ID,
            false,
            JobScreeningQuestionInputType.CHECKBOX,
          ),
        ]);
      });

      it('saves two options checked for the same checkbox question', async () => {
        const answers = [
          createAnswer(REQUIRED_QUESTION_ID),
          createAnswer(CHECKBOX_QUESTION_ID, 'yes'),
          createAnswer(CHECKBOX_QUESTION_ID, 'no'),
        ];

        await service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers,
        });

        expect(
          jobApplicationQuestionAnswerRepository.createMany,
        ).toHaveBeenCalledWith(
          [
            expect.objectContaining({ allowsMultipleAnswers: false }),
            expect.objectContaining({
              jobScreeningQuestionId: CHECKBOX_QUESTION_ID,
              answerValue: 'yes',
              allowsMultipleAnswers: true,
            }),
            expect.objectContaining({
              jobScreeningQuestionId: CHECKBOX_QUESTION_ID,
              answerValue: 'no',
              allowsMultipleAnswers: true,
            }),
          ],
          MANAGER,
        );
        expect(jobApplicationsService.submit).toHaveBeenCalled();
      });

      it('rejects the same checkbox option checked twice', async () => {
        await expect(
          service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
            answers: [
              createAnswer(REQUIRED_QUESTION_ID),
              createAnswer(CHECKBOX_QUESTION_ID, 'yes'),
              createAnswer(CHECKBOX_QUESTION_ID, 'yes'),
            ],
          }),
        ).rejects.toThrow(BadRequestException);
        expect(
          jobApplicationQuestionAnswerRepository.createMany,
        ).not.toHaveBeenCalled();
      });

      it('rejects two answers to a single-answer question', async () => {
        await expect(
          service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
            answers: [
              createAnswer(REQUIRED_QUESTION_ID, 'yes'),
              createAnswer(REQUIRED_QUESTION_ID, 'no'),
            ],
          }),
        ).rejects.toThrow(BadRequestException);
        expect(
          jobApplicationQuestionAnswerRepository.createMany,
        ).not.toHaveBeenCalled();
      });
    });

    it("rejects answers when the job's school isn't verified", async () => {
      jobApplicationsService.findJobOpenToApply.mockRejectedValue(
        new BadRequestException("This job isn't accepting applications yet"),
      );

      await expect(
        service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers: [createAnswer(REQUIRED_QUESTION_ID)],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(jobApplicationsService.findJobOpenToApply).toHaveBeenCalledWith(
        JOB_ID,
      );
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).not.toHaveBeenCalled();
    });

    it('rejects answers to an incomplete application before saving any', async () => {
      jobApplicationsService.checkIsComplete.mockRejectedValue(
        new BadRequestException(['email must be an email']),
      );

      await expect(
        service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers: [createAnswer(REQUIRED_QUESTION_ID)],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(jobApplicationsService.checkIsComplete).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).not.toHaveBeenCalled();
    });

    it('checks the application has a resume before saving answers', async () => {
      jobApplicationsService.findById.mockResolvedValue({
        ...createMock<JobApplicationEntity>(),
        jobApplicationId: JOB_APPLICATION_ID,
        jobId: JOB_ID,
        contactId: CANDIDATE_ID,
        status: JobApplicationStatusEnum.DRAFT,
        resumeId: null,
      });

      await service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
        answers: [createAnswer(REQUIRED_QUESTION_ID)],
      });

      expect(jobApplicationsService.checkIsComplete).toHaveBeenCalledWith(
        expect.objectContaining({ hasResume: false }),
      );
    });

    it("rejects answers to another candidate's application", async () => {
      jobApplicationsService.findById.mockResolvedValue({
        ...createMock<JobApplicationEntity>(),
        jobApplicationId: JOB_APPLICATION_ID,
        jobId: JOB_ID,
        contactId: null,
        status: JobApplicationStatusEnum.DRAFT,
      });

      await expect(
        service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers: [createAnswer(REQUIRED_QUESTION_ID)],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).not.toHaveBeenCalled();
    });

    it('rejects answers to a submitted application', async () => {
      mockApplication(JobApplicationStatusEnum.APPLIED);

      await expect(
        service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers: [createAnswer(REQUIRED_QUESTION_ID)],
        }),
      ).rejects.toThrow(ConflictException);
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).not.toHaveBeenCalled();
    });

    it('rejects answers that leave a required question unanswered', async () => {
      await expect(
        service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
          answers: [createAnswer(OPTIONAL_QUESTION_ID)],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).not.toHaveBeenCalled();
    });

    it('counts required answers saved on an earlier attempt', async () => {
      jobApplicationQuestionAnswerRepository.findByQuestionIds.mockResolvedValue(
        [
          {
            ...createMock<JobApplicationQuestionAnswerEntity>(),
            ...createAnswer(REQUIRED_QUESTION_ID),
          },
        ],
      );

      await service.submitScreeningAnswers(CANDIDATE, JOB_APPLICATION_ID, {
        answers: [createAnswer(OPTIONAL_QUESTION_ID)],
      });

      expect(jobApplicationsService.submit).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        CANDIDATE_ID,
        expect.any(Function),
      );
    });

    it('submits without saving when every optional question is skipped', async () => {
      jobScreeningQuestionsService.findByJobId.mockResolvedValue([
        createQuestion(OPTIONAL_QUESTION_ID, false),
      ]);

      const result = await service.submitScreeningAnswers(
        CANDIDATE,
        JOB_APPLICATION_ID,
        {
          answers: [],
        },
      );

      expect(result).toEqual([]);
      expect(
        jobApplicationQuestionAnswerRepository.createMany,
      ).not.toHaveBeenCalled();
      expect(jobApplicationsService.submit).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        CANDIDATE_ID,
        expect.any(Function),
      );
    });
  });
});
