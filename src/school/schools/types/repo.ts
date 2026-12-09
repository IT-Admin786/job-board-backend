import { CreateSchoolDto, UpdateSchoolDto } from '@/school/schools/dto';
import { SchoolLevelEnum } from '@/shared/types';

// The levels column is NOT NULL, so the service turns an explicit null from
// the request into an empty list before it reaches the repository.
export type SchoolCreate = Omit<CreateSchoolDto, 'levels'> & {
  levels?: SchoolLevelEnum[];
  verifiedAt?: Date | null;
  createdBy?: string | null;
};

export type SchoolUpdate = Omit<UpdateSchoolDto, 'levels'> & {
  levels?: SchoolLevelEnum[];
};
