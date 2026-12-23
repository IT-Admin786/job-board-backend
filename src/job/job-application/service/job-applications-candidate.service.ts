import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { ContactEntity } from '@/auth/contacts/entity';
import { CreateManyJobApplicationQuestionAnswersDto } from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import { JobApplicationQuestionAnswersService } from '@/job/job-application-question-answers/service';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { handleForeignKeyNotFound } from '@/shared/utils';
import { JobApplicationsService } from './job-applications.service';

// Actions only a logged-in candidate can take on their own applications.
@Injectable()
export class JobApplicationsCandidateService {
  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobApplicationQuestionAnswersService: JobApplicationQuestionAnswersService,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  // Saves the candidate's screening answers and submits the application.
  // Optional questions can be skipped, so answers may be empty.
  async submitScreeningAnswers(
    candidate: ContactEntity,
    jobApplicationId: string,
    dto: CreateManyJobApplicationQuestionAnswersDto,
  ) {
    const { answers } = dto;

    const jobApplication = await handleForeignKeyNotFound(
      async () => await this.jobApplicationsService.findById(jobApplicationId),
      'Job application not found',
    );

    this.jobApplicationsService.assertOwner(jobApplication, candidate);
    this.jobApplicationsService.checkIsDraft(jobApplication);
    await this.jobApplicationsService.findJobOpenToApply(jobApplication.jobId);
    // Saving the answers submits the application, so it has to be complete
    // before any answer is saved.
    await this.jobApplicationsService.checkIsComplete({
      ...jobApplication,
      hasResume: jobApplication.resumeId != null,
    });

    // Loaded with their options and ideal answers.
    const questions = await this.jobScreeningQuestionsService.findByJobId(
      jobApplication.jobId,
    );
    const questionsById = new Map(
      questions.map((question) => [question.jobScreeningQuestionId, question]),
    );

    const answerKeys = new Set<string>();

    const data = answers.map((answer) => {
      const question = questionsById.get(answer.jobScreeningQuestionId);

      if (question == null) {
        throw new BadRequestException(
          'Screening question does not belong to the job of this application',
        );
      }

      this.jobApplicationQuestionAnswersService.validateAnswerValue(
        question,
        answer.answerValue,
      );

      const answerKey = this.jobApplicationQuestionAnswersService.getAnswerKey(
        question,
        answer,
      );

      if (answerKeys.has(answerKey)) {
        throw new BadRequestException(
          'A screening question is answered more than once',
        );
      }

      answerKeys.add(answerKey);

      return {
        ...answer,
        jobApplicationId,
        isIdeal: this.jobApplicationQuestionAnswersService.isIdealAnswer(
          question,
          answer.answerValue,
        ),
        allowsMultipleAnswers:
          this.jobApplicationQuestionAnswersService.allowsMultipleAnswers(
            question,
          ),
      };
    });

    const existingAnswers =
      await this.jobApplicationQuestionAnswersService.findByQuestionIds(
        jobApplicationId,
        [...questionsById.keys()],
      );

    const isAlreadyAnswered = existingAnswers.some((existingAnswer) => {
      const question = questionsById.get(existingAnswer.jobScreeningQuestionId);

      return (
        question != null &&
        answerKeys.has(
          this.jobApplicationQuestionAnswersService.getAnswerKey(
            question,
            existingAnswer,
          ),
        )
      );
    });

    if (isAlreadyAnswered) {
      throw new ConflictException(
        'A screening question in the request is already answered',
      );
    }

    // Answers saved on an earlier attempt count towards the required ones.
    const answeredQuestionIds = new Set(
      [...existingAnswers, ...answers].map(
        (answer) => answer.jobScreeningQuestionId,
      ),
    );
    const isRequiredUnanswered = questions.some(
      (question) =>
        question.isRequired &&
        !answeredQuestionIds.has(question.jobScreeningQuestionId),
    );

    if (isRequiredUnanswered) {
      throw new BadRequestException('Answer every required screening question');
    }

    let savedAnswers: JobApplicationQuestionAnswerEntity[] = [];

    // The answers are saved in the submit's transaction, only once it
    // changed the draft: a rejected submit saves none, and a failed save
    // leaves the application a draft.
    const isSubmitted = await this.jobApplicationsService.submit(
      jobApplicationId,
      candidate.contactId,
      async (manager) => {
        if (data.length !== 0) {
          savedAnswers =
            await this.jobApplicationQuestionAnswersService.createMany(
              data,
              manager,
            );
        }
      },
    );

    // Another request submitted it, or relinked it to another contact, after
    // the checks above.
    if (!isSubmitted) {
      throw new ConflictException('This application is already submitted');
    }

    return savedAnswers;
  }
}
