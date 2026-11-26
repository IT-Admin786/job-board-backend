import { CreateJobProfileScreeningQuestionDto } from '@/job/job-profile-screening-questions/dto';

export type JobProfileScreeningQuestionCreate = Omit<
  CreateJobProfileScreeningQuestionDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobProfileScreeningQuestionUpdate =
  Partial<JobProfileScreeningQuestionCreate>;
