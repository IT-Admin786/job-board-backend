import { JobEntity } from '@/job/jobs/entity';
import { AddressEntity } from '@/school/addresses/entity';

// A raw query row: city, state and stateCode are null for a job without an
// address, and totalApplicants is a COUNT, which pg returns as a string.
export type EmployerActiveJob = Pick<
  JobEntity,
  'jobId' | 'title' | 'slug' | 'contractType' | 'locationType'
> & {
  postedOn: string | null;
  city: AddressEntity['city'] | null;
  state: AddressEntity['state'] | null;
  stateCode: AddressEntity['stateCode'];
  totalApplicants: string;
};

export type EmployerRecruitingStats = {
  activeJobs: number;
  totalApplicants: number;
  positionsFilled: number;
};
