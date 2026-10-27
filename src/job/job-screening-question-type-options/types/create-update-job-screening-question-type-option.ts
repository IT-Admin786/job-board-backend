import { CreateJobScreeningQuestionTypeOptionDto } from '@/job/job-screening-question-type-options/dto';

export type JobScreeningQuestionTypeOptionCreate = Omit<
  CreateJobScreeningQuestionTypeOptionDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobScreeningQuestionTypeOptionUpdate =
  Partial<JobScreeningQuestionTypeOptionCreate>;
