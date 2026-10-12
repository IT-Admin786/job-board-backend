import { CreateJobApplicationAddressDto } from '@/job/job-application-addresses/dto';
import { PointType } from '@/shared/types';

export type JobApplicationAddressCreate = Omit<
  CreateJobApplicationAddressDto,
  'latitude' | 'longitude'
> & {
  location: PointType | null;
};

export type JobApplicationAddressUpdate = Partial<JobApplicationAddressCreate>;
