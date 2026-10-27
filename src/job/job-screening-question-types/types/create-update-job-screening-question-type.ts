import { CreateJobScreeningQuestionTypeDto } from '@/job/job-screening-question-types/dto';

export type JobScreeningQuestionTypeCreate = Omit<
  CreateJobScreeningQuestionTypeDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobScreeningQuestionTypeUpdate =
  Partial<JobScreeningQuestionTypeCreate>;
