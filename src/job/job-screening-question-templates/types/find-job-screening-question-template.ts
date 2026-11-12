import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';

export interface JobScreeningQuestionTemplateExistsOptions {
  withDeleted?: boolean;
  // Only count templates with one of these input types.
  questionInputTypes?: JobScreeningQuestionInputType[];
}

export interface JobScreeningQuestionTemplateFindOne {
  jobProfileId: string;
  question: string;
}
