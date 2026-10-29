import { CreateJobScreeningQuestionOptionDto } from '@/job/job-screening-question-options/dto';

export type JobScreeningQuestionOptionUpdate = Partial<
  Omit<CreateJobScreeningQuestionOptionDto, 'jobScreeningQuestionId'>
>;
