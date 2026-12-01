import { DeepPartial } from 'typeorm';

import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import { CreateJobScreeningQuestionDto } from '@/job/job-screening-questions/dto';

// The DTO's options and ideal answers become rows saved through the
// relation cascade.
export type JobScreeningQuestionCreate = Omit<
  CreateJobScreeningQuestionDto,
  'options' | 'idealAnswers'
> & {
  options?: DeepPartial<JobScreeningQuestionOptionEntity>[];
  idealAnswers?: DeepPartial<JobScreeningIdealAnswerEntity>[];
};

export type JobScreeningQuestionUpdate = Partial<
  Omit<JobScreeningQuestionCreate, 'jobId'>
>;

export interface JobScreeningQuestionAnswerValues {
  options?: { value: string }[];
  idealAnswers?: { idealAnswer: string }[];
  minValue?: number | null;
  maxValue?: number | null;
}

// Answer values of a new question, as saved.
export interface JobScreeningQuestionCreateAnswerValues {
  options?: { value: string; label: string }[];
  idealAnswers?: { idealAnswer: string }[];
  minValue?: number | null;
  maxValue?: number | null;
}
