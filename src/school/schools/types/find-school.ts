import { CreateSchoolDto } from '@/school/schools/dto';

export type SchoolCreate = CreateSchoolDto & { verifiedAt?: Date | null };

export interface SchoolFindOne {
  name?: string;
  slug?: string;
}
