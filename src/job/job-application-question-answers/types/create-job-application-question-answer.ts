import { CreateJobApplicationQuestionAnswerDto } from '@/job/job-application-question-answers/dto';

// isIdeal is worked out by the service, never sent by the applicant.
export type JobApplicationQuestionAnswerCreate =
  CreateJobApplicationQuestionAnswerDto & {
    isIdeal: boolean;
  };
