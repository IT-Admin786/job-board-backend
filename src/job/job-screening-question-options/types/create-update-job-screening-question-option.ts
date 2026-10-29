import { CreateJobScreeningQuestionOptionDto } from '@/job/job-screening-question-options/dto';

export type JobScreeningQuestionOptionCreate =
  CreateJobScreeningQuestionOptionDto;

export type JobScreeningQuestionOptionUpdate = Partial<
  Omit<JobScreeningQuestionOptionCreate, 'jobScreeningQuestionId'>
>;
