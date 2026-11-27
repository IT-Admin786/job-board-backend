import { CreateJobProfileScreeningQuestionDto } from '@/job/job-profile-screening-questions/dto';

export type JobProfileScreeningQuestionCreate = Omit<
  CreateJobProfileScreeningQuestionDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

// Only the fields present are written; `deactivated` is resolved to
// deactivated_at inside the UPDATE so it never relies on a stale read.
export type JobProfileScreeningQuestionUpdate = Partial<
  Omit<JobProfileScreeningQuestionCreate, 'deactivatedAt'>
> & {
  deactivated?: boolean;
};
