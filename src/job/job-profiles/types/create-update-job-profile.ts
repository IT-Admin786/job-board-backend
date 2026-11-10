import { JobCategoryEntity } from '@/job/job-categories/entity';
import { CreateJobProfileDto } from '@/job/job-profiles/dto';

export type JobProfileCreate = Omit<CreateJobProfileDto, 'deactivated'> & {
  deactivatedAt: Date | null;
  category?: JobCategoryEntity;
};

export type JobProfileUpdate = Partial<JobProfileCreate>;
