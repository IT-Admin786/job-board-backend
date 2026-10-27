import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';

export interface JobScreeningQuestionSource {
  jobScreeningQuestionTypeId: string | null;
  customQuestion: string | null;
  customQuestionInputType: JobScreeningQuestionInputType | null;
}

export type JobScreeningQuestionCreate = JobScreeningQuestionSource & {
  jobId: string;
  dealBreaker?: boolean;
  isRequired?: boolean;
};

export type JobScreeningQuestionUpdate = Partial<
  Omit<JobScreeningQuestionCreate, 'jobId'>
>;
