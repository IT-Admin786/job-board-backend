import { CreateJobScreeningQuestionOptionDto } from '@/job/job-screening-question-options/dto';

export type JobScreeningQuestionOptionCreate = Omit<
  CreateJobScreeningQuestionOptionDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobScreeningQuestionOptionUpdate =
  Partial<JobScreeningQuestionOptionCreate>;
