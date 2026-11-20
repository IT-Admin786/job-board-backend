import { CreateSchoolDto } from '@/school/schools/dto';

export type SchoolCreate = CreateSchoolDto & {
  verifiedAt?: Date | null;
  createdBy?: string | null;
};
