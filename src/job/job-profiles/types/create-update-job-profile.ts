import { CreateJobProfileDto } from '@/job/job-profiles/dto';

export type JobProfileCreate = Omit<CreateJobProfileDto, 'deactivated'> & {
  deactivatedAt: Date | null;
};

export type JobProfileUpdate = Partial<JobProfileCreate>;
