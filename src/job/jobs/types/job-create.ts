import { CreateJobDto } from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';

// Employer-posted jobs have no staff manager, and have no school when the
// employer posts without one.
export type CreateJobData = Omit<
  CreateJobDto,
  'staffManagerId' | 'schoolId'
> & {
  schoolId: string | null;
};

export type JobEmployer = Omit<
  JobEntity,
  'managerId' | 'staffManagerId' | 'manager' | 'staffManager'
>;

export type FindApplicationsForJobDto = {
  job: JobEntity;
  page: number;
  limit: number;
};
