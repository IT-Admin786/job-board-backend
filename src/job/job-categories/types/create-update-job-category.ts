import { CreateJobCategoryDto } from '@/job/job-categories/dto';

export type JobCategoryCreate = Omit<CreateJobCategoryDto, 'deactivated'> & {
  deactivatedAt: Date | null;
};

export type JobCategoryUpdate = Partial<JobCategoryCreate>;
